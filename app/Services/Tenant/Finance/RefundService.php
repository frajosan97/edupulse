<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\RefundFilters;
use App\Enums\Currency;
use App\Models\FinancialAccount;
use App\Models\Refund;
use App\Models\Student;
use App\Models\StudentCredit;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RefundService
{
    public function paginate(RefundFilters $filters): LengthAwarePaginator
    {
        return $this->filteredQuery($filters)
            ->with([
                'student:id,admission_number,user_id',
                'student.user:id,first_name,last_name',
                'financialAccount:id,name,account_type',
                'credit:id,credit_number,balance,currency,status',
                'journalEntry:id,entry_number,status',
            ])
            ->orderBy($filters->sort, $filters->dir)
            ->orderByDesc('id')
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    public function create(array $data): Refund
    {
        return DB::transaction(function () use ($data): Refund {
            $credit = StudentCredit::query()
                ->lockForUpdate()
                ->findOrFail($data['student_credit_id']);

            if ($credit->status === 'cancelled') {
                throw new \DomainException('Cancelled credits cannot be refunded.');
            }

            if ((float) $credit->balance <= 0) {
                throw new \DomainException('Credit has no available balance.');
            }

            $amount = (float) $data['amount'];
            if ($amount > (float) $credit->balance + 0.009) {
                throw new \DomainException(
                    'Refund amount exceeds the available credit balance.'
                );
            }

            $refund = Refund::query()->create([
                'student_id' => $credit->student_id,
                'student_credit_id' => $credit->id,
                'financial_account_id' => (int) $data['financial_account_id'],
                'refund_number' => $data['refund_number'] ?? $this->generateRefundNumber(),
                'refund_method' => $data['refund_method'],
                'reference_number' => $data['reference_number'] ?? null,
                'amount' => $amount,
                'currency' => $data['currency'] ?? $credit->currency ?? Currency::defaultCode(),
                'reason' => $data['reason'],
                'status' => 'pending',
                'requested_by' => auth()->id(),
                'notes' => $data['notes'] ?? null,
            ]);

            return $refund->fresh()->load($this->relations());
        });
    }

    public function update(Refund $refund, array $data): Refund
    {
        if ($refund->status !== 'pending') {
            throw new \DomainException('Only pending refunds can be edited.');
        }

        $refund->update([
            'financial_account_id' => $data['financial_account_id'] ?? $refund->financial_account_id,
            'refund_method' => $data['refund_method'] ?? $refund->refund_method,
            'reference_number' => $data['reference_number'] ?? $refund->reference_number,
            'amount' => $data['amount'] ?? $refund->amount,
            'reason' => $data['reason'] ?? $refund->reason,
            'notes' => $data['notes'] ?? $refund->notes,
        ]);

        return $refund->fresh()->load($this->relations());
    }

    public function approve(Refund $refund): Refund
    {
        if ($refund->status !== 'pending') {
            throw new \DomainException('Only pending refunds can be approved.');
        }

        $refund->update([
            'status' => 'approved',
            'approved_by' => auth()->id(),
            'approved_at' => now(),
        ]);

        return $refund->fresh()->load($this->relations());
    }

    public function reject(Refund $refund, ?string $notes = null): Refund
    {
        if (!in_array($refund->status, ['pending', 'approved'], true)) {
            throw new \DomainException('Only pending or approved refunds can be rejected.');
        }

        $refund->update([
            'status' => 'rejected',
            'notes' => $notes ?? $refund->notes,
        ]);

        return $refund->fresh()->load($this->relations());
    }

    public function process(Refund $refund): Refund
    {
        if ($refund->status !== 'approved') {
            throw new \DomainException('Only approved refunds can be processed.');
        }

        return DB::transaction(function () use ($refund): Refund {
            $credit = StudentCredit::query()
                ->lockForUpdate()
                ->findOrFail($refund->student_credit_id);

            $amount = (float) $refund->amount;
            if ($amount > (float) $credit->balance + 0.009) {
                throw new \DomainException(
                    'Refund amount exceeds the available credit balance.'
                );
            }

            $credit->amount_refunded = number_format(
                (float) $credit->amount_refunded + $amount,
                2,
                '.',
                ''
            );
            $credit->balance = max(
                0,
                (float) $credit->amount - (float) $credit->amount_used - (float) $credit->amount_refunded
            );
            $credit->status = $credit->balance <= 0
                ? 'refunded'
                : 'partially_refunded';
            $credit->save();

            $refund->update([
                'status' => 'processed',
                'processed_at' => now(),
                'processed_by' => auth()->id(),
            ]);

            return $refund->fresh()->load($this->relations());
        });
    }

    public function cancel(Refund $refund): Refund
    {
        if (in_array($refund->status, ['processed', 'cancelled'], true)) {
            throw new \DomainException('Processed or already-cancelled refunds cannot be cancelled.');
        }

        $refund->update(['status' => 'cancelled']);

        return $refund->fresh()->load($this->relations());
    }

    public function delete(Refund $refund): void
    {
        if (!in_array($refund->status, ['pending', 'rejected', 'cancelled'], true)) {
            throw new \DomainException(
                'Only pending, rejected, or cancelled refunds can be deleted.'
            );
        }

        $refund->delete();
    }

    public function loadForShow(Refund $refund): Refund
    {
        return $refund->load($this->relations());
    }

    /** @return array<string, mixed> */
    public function formOptions(): array
    {
        $creditsByStudent = StudentCredit::query()
            ->whereIn('status', ['available', 'partially_used', 'partially_refunded'])
            ->where('balance', '>', 0)
            ->orderByDesc('id')
            ->get(['id', 'student_id', 'credit_number', 'balance', 'currency'])
            ->groupBy('student_id')
            ->map(fn($group): array => $group->map(fn($c): array => [
                'value' => $c->id,
                'label' => "{$c->credit_number} — {$c->currency} " . number_format((float) $c->balance, 2),
                'balance' => (float) $c->balance,
                'currency' => $c->currency,
                'credit_number' => $c->credit_number,
            ])->all())
            ->all();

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
            'financial_accounts' => FinancialAccount::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'account_type'])
                ->map(fn($a): array => [
                    'value' => $a->id,
                    'label' => "{$a->name} ({$a->account_type})",
                ])
                ->all(),
            'refund_methods' => $this->refundMethodOptions(),
            'currencies' => Currency::options(),
            'credits_by_student' => $creditsByStudent,
        ];
    }

    /** @return array<int, array{value: string, label: string}> */
    private function refundMethodOptions(): array
    {
        return collect(['cash', 'bank_transfer', 'cheque', 'mpesa', 'card', 'other'])
            ->map(fn($m): array => ['value' => $m, 'label' => Str::headline($m)])
            ->all();
    }

    private function filteredQuery(RefundFilters $filters): Builder
    {
        return Refund::query()
            ->when($filters->search !== null, function (Builder $q) use ($filters): void {
                $term = '%' . addcslashes($filters->search, '\\%_') . '%';
                $q->where(function (Builder $w) use ($term): void {
                    $w->where('refund_number', 'like', $term)
                        ->orWhere('reference_number', 'like', $term)
                        ->orWhere('reason', 'like', $term)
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
            ->when($filters->refundMethod !== null, fn(Builder $q) => $q->where('refund_method', $filters->refundMethod));
    }

    private function generateRefundNumber(): string
    {
        $prefix = 'RFD-' . now()->format('Ymd') . '-';
        $last = Refund::query()
            ->where('refund_number', 'like', $prefix . '%')
            ->orderByDesc('refund_number')
            ->lockForUpdate()
            ->value('refund_number');

        $seq = 1;
        if ($last && preg_match('/(\d+)$/', (string) $last, $m)) {
            $seq = ((int) $m[1]) + 1;
        }

        return $prefix . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
    }

    /** @return list<string> */
    private function relations(): array
    {
        return [
            'student:id,admission_number,user_id',
            'student.user:id,first_name,last_name',
            'financialAccount:id,name,account_type',
            'credit:id,credit_number,balance,currency,status',
            'journalEntry:id,entry_number,status',
        ];
    }
}