<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\StudentCreditFilters;
use App\Enums\Currency;
use App\Models\FeeInvoice;
use App\Models\Student;
use App\Models\StudentCredit;
use App\Models\StudentCreditApplication;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class StudentCreditService
{
    public function paginate(StudentCreditFilters $filters): LengthAwarePaginator
    {
        return $this->filteredQuery($filters)
            ->with([
                'student:id,admission_number,user_id',
                'student.user:id,first_name,last_name',
                'payment:id,receipt_number,amount',
            ])
            ->orderBy($filters->sort, $filters->dir)
            ->orderByDesc('id')
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    public function create(array $data): StudentCredit
    {
        return DB::transaction(function () use ($data): StudentCredit {
            $amount = (float) $data['amount'];

            return StudentCredit::query()->create([
                'student_id' => (int) $data['student_id'],
                'payment_id' => $data['payment_id'] ?? null,
                'credit_number' => $data['credit_number'] ?? $this->generateCreditNumber(),
                'amount' => $amount,
                'amount_used' => 0,
                'amount_refunded' => 0,
                'balance' => $amount,
                'currency' => $data['currency'] ?? Currency::defaultCode(),
                'source_type' => $data['source_type'] ?? 'manual',
                'source_id' => $data['source_id'] ?? null,
                'status' => 'available',
                'notes' => $data['notes'] ?? null,
                'created_by' => auth()->id(),
            ])->load([
                        'student:id,admission_number,user_id',
                        'student.user:id,first_name,last_name',
                    ]);
        });
    }

    public function apply(StudentCredit $credit, array $data): StudentCredit
    {
        if ($credit->status === 'cancelled') {
            throw new \DomainException('Cancelled credits cannot be applied.');
        }

        if ((float) $credit->balance <= 0) {
            throw new \DomainException('Credit has no available balance.');
        }

        $invoice = FeeInvoice::query()
            ->where('student_id', $credit->student_id)
            ->lockForUpdate()
            ->findOrFail($data['fee_invoice_id']);

        if ((float) $invoice->balance <= 0) {
            throw new \DomainException('Invoice has no outstanding balance.');
        }

        if (in_array($invoice->status, ['draft', 'cancelled', 'paid'], true)) {
            throw new \DomainException(
                'Credits can only be applied to issued or partially paid invoices.'
            );
        }

        $amount = min(
            (float) ($data['amount'] ?? $credit->balance),
            (float) $credit->balance,
            (float) $invoice->balance,
        );

        if ($amount <= 0) {
            throw new \DomainException('Amount must be greater than zero.');
        }

        return DB::transaction(function () use ($credit, $invoice, $amount): StudentCredit {
            StudentCreditApplication::query()->create([
                'student_credit_id' => $credit->id,
                'fee_invoice_id' => $invoice->id,
                'amount' => $amount,
                'applied_at' => now(),
                'applied_by' => auth()->id(),
            ]);

            $credit->amount_used = number_format((float) $credit->amount_used + $amount, 2, '.', '');
            $credit->balance = max(
                0,
                (float) $credit->amount - (float) $credit->amount_used - (float) $credit->amount_refunded
            );
            $credit->status = $credit->balance <= 0 ? 'used' : 'partially_used';
            $credit->save();

            $invoice->recalculate();

            return $credit->fresh()->load([
                'student:id,admission_number,user_id',
                'student.user:id,first_name,last_name',
                'applications.invoice:id,invoice_number,total,balance,status',
            ]);
        });
    }

    public function cancel(StudentCredit $credit): StudentCredit
    {
        if ($credit->status === 'cancelled') {
            return $credit;
        }

        if ((float) $credit->amount_used > 0 || (float) $credit->amount_refunded > 0) {
            throw new \DomainException(
                'Credits that have been applied or refunded cannot be cancelled.'
            );
        }

        $credit->update(['status' => 'cancelled']);

        return $credit->fresh();
    }

    public function delete(StudentCredit $credit): void
    {
        if ((float) $credit->amount_used > 0 || (float) $credit->amount_refunded > 0) {
            throw new \DomainException(
                'Credits that have been applied or refunded cannot be deleted.'
            );
        }

        $credit->delete();
    }

    public function loadForShow(StudentCredit $credit): StudentCredit
    {
        return $credit->load([
            'student:id,admission_number,user_id',
            'student.user:id,first_name,last_name',
            'payment:id,receipt_number,amount,paid_at',
            'applications.invoice:id,invoice_number,total,balance,status',
            'refunds:id,student_credit_id,refund_number,amount,status',
        ]);
    }

    /**
     * Open invoices for the credit's student — used by the apply dialog.
     *
     * @return array<int, array{id: int, invoice_number: string, balance: float, due_date: string|null}>
     */
    public function openInvoicesFor(StudentCredit $credit): array
    {
        return FeeInvoice::query()
            ->where('student_id', $credit->student_id)
            ->whereIn('status', ['issued', 'partially_paid'])
            ->where('balance', '>', 0)
            ->orderByRaw('due_date IS NULL, due_date ASC')
            ->orderBy('invoice_date')
            ->get(['id', 'invoice_number', 'balance', 'due_date'])
            ->map(fn($i): array => [
                'id' => $i->id,
                'invoice_number' => $i->invoice_number,
                'balance' => (float) $i->balance,
                'due_date' => $i->due_date?->toDateString(),
            ])
            ->all();
    }

    /** @return array<string, mixed> */
    public function formOptions(): array
    {
        return [
            'students' => Student::query()
                ->with('user:id,first_name,last_name')
                ->orderBy('admission_number')
                ->get(['id', 'admission_number', 'user_id'])
                ->map(fn($s): array => [
                    'value' => $s->id,
                    'label' => trim("{$s->admission_number} — {$s->user?->first_name} {$s->user?->last_name}"),
                ])
                ->all(),
            'currencies' => Currency::options(),
            'statuses' => collect(StudentCreditFilters::STATUSES)
                ->map(fn($s): array => ['value' => $s, 'label' => Str::headline($s)])
                ->all(),
            'source_types' => collect(['manual', 'payment', 'overpayment', 'adjustment'])
                ->map(fn($s): array => ['value' => $s, 'label' => Str::headline($s)])
                ->all(),
        ];
    }

    private function filteredQuery(StudentCreditFilters $filters): Builder
    {
        return StudentCredit::query()
            ->when($filters->search !== null, function (Builder $q) use ($filters): void {
                $term = '%' . addcslashes($filters->search, '\\%_') . '%';
                $q->where(function (Builder $w) use ($term): void {
                    $w->where('credit_number', 'like', $term)
                        ->orWhere('notes', 'like', $term)
                        ->orWhereHas('student', function (Builder $s) use ($term): void {
                            $s->where('admission_number', 'like', $term)
                                ->orWhereHas('user', function (Builder $u) use ($term): void {
                                    $u->where('first_name', 'like', $term)
                                        ->orWhere('last_name', 'like', $term);
                                });
                        });
                });
            })
            ->when($filters->status !== null, fn(Builder $q) => $q->where('status', $filters->status))
            ->when($filters->studentId !== null, fn(Builder $q) => $q->where('student_id', $filters->studentId))
            ->when($filters->currency !== null, fn(Builder $q) => $q->where('currency', $filters->currency));
    }

    private function generateCreditNumber(): string
    {
        $prefix = 'CRD-' . now()->format('Ymd') . '-';
        $last = StudentCredit::query()
            ->where('credit_number', 'like', $prefix . '%')
            ->orderByDesc('credit_number')
            ->lockForUpdate()
            ->value('credit_number');

        $seq = 1;
        if ($last && preg_match('/(\d+)$/', (string) $last, $m)) {
            $seq = ((int) $m[1]) + 1;
        }

        return $prefix . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
    }
}