<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\PaymentFilters;
use App\Enums\Currency;
use App\Models\FeeInvoice;
use App\Models\FinancialAccount;
use App\Models\Payment;
use App\Models\PaymentAllocation;
use App\Models\PaymentMethod;
use App\Models\Student;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class PaymentService
{
    public function paginate(PaymentFilters $filters): LengthAwarePaginator
    {
        return $this->filteredQuery($filters)
            ->with([
                'student:id,admission_number,user_id',
                'student.user:id,first_name,last_name',
                'financialAccount:id,name,account_type',
                'paymentMethod:id,type,name',
                'allocations.invoice:id,invoice_number,total,balance,status,due_date',
                'receiver:id,name',
            ])
            ->withSum('allocations as allocated_amount', 'amount')
            ->orderBy($filters->sort, $filters->dir)
            ->orderByDesc('id')
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    public function summary(PaymentFilters $filters): array
    {
        $base = $this->filteredQuery($filters);

        $totalCount = (clone $base)->count();
        $totalAmount = (float) (clone $base)->sum('amount');
        $allocatedAmount = (float) PaymentAllocation::query()
            ->whereIn('payment_id', (clone $base)->select('id'))
            ->sum('amount');

        return [
            'total_count' => $totalCount,
            'total_amount' => $totalAmount,
            'allocated_amount' => $allocatedAmount,
            'unallocated_amount' => max(0.0, $totalAmount - $allocatedAmount),
            'currency' => Currency::defaultCode(),
        ];
    }

    public function create(array $data): Payment
    {
        $method = PaymentMethod::query()->findOrFail((int) $data['payment_method_id']);

        if (!$method->is_active) {
            throw new \DomainException('Selected payment method is not active.');
        }

        if (!$method->hasRequiredCredentials()) {
            throw new \DomainException(
                "Payment method \"{$method->name}\" is missing required credentials."
            );
        }

        $isMpesa = str_starts_with(strtolower((string) $method->type), 'mpesa');
        $useStk = $isMpesa && (bool) ($data['use_stk_push'] ?? false);

        return DB::transaction(function () use ($data, $method, $useStk): Payment {
            $payment = Payment::query()->create([
                'student_id' => (int) $data['student_id'],
                'financial_account_id' => (int) $data['financial_account_id'],
                'payment_method_id' => $method->id,
                'receipt_number' => $data['receipt_number'] ?? $this->generateReceiptNumber(),
                'reference_number' => $this->resolveReference($data),
                'amount' => (float) $data['amount'],
                'currency' => Currency::defaultCode(),
                'status' => $useStk
                    ? Payment::STATUS_PENDING
                    : ($data['status'] ?? Payment::STATUS_COMPLETED),
                'paid_at' => $useStk
                    ? now()
                    : ($data['paid_at'] ?? now()),
                'received_by' => auth()->id(),
                'notes' => $data['notes'] ?? null,
            ]);

            if ($payment->status === Payment::STATUS_COMPLETED) {
                $this->applyAllocationStrategy($payment, $data);
            }

            if ($useStk) {
                $this->dispatchStkPush($payment, (string) ($data['phone'] ?? ''));
            }

            return $payment->fresh()->load([
                'student:id,admission_number,user_id',
                'student.user:id,first_name,last_name',
                'financialAccount:id,name,account_type',
                'paymentMethod:id,type,name',
                'allocations.invoice:id,invoice_number,total,balance,status,due_date',
                'receiver:id,name',
            ]);
        });
    }

    public function update(Payment $payment, array $data): Payment
    {
        if ($payment->status !== Payment::STATUS_COMPLETED) {
            throw new \DomainException('Only completed payments can be edited.');
        }

        $payment->update([
            'reference_number' => $data['reference_number'] ?? $payment->reference_number,
            'notes' => $data['notes'] ?? $payment->notes,
        ]);

        return $payment->fresh();
    }

    public function allocate(Payment $payment, array $data): Payment
    {
        if ($payment->status !== Payment::STATUS_COMPLETED) {
            throw new \DomainException('Only completed payments can be allocated.');
        }

        $remaining = (float) $payment->amount - $payment->allocatedAmount();
        if ($remaining <= 0) {
            throw new \DomainException('Payment is already fully allocated.');
        }

        $invoice = FeeInvoice::query()
            ->where('student_id', $payment->student_id)
            ->lockForUpdate()
            ->findOrFail($data['fee_invoice_id']);

        if ((float) $invoice->balance <= 0) {
            throw new \DomainException('Invoice has no outstanding balance.');
        }

        $amount = min((float) $data['amount'], $remaining, (float) $invoice->balance);
        if ($amount <= 0) {
            throw new \DomainException('Amount must be greater than zero.');
        }

        return DB::transaction(function () use ($payment, $invoice, $amount): Payment {
            PaymentAllocation::query()->create([
                'payment_id' => $payment->id,
                'fee_invoice_id' => $invoice->id,
                'amount' => $amount,
                'allocated_at' => now(),
                'allocated_by' => auth()->id(),
            ]);

            $invoice->recalculate();

            return $payment->fresh()->load([
                'student:id,admission_number,user_id',
                'student.user:id,first_name,last_name',
                'financialAccount:id,name,account_type',
                'paymentMethod:id,type,name',
                'allocations.invoice:id,invoice_number,total,balance,status',
            ]);
        });
    }

    public function reverse(Payment $payment, ?string $reason = null): Payment
    {
        if ($payment->status === Payment::STATUS_REVERSED) {
            return $payment;
        }

        if ($payment->status !== Payment::STATUS_COMPLETED) {
            throw new \DomainException('Only completed payments can be reversed.');
        }

        return DB::transaction(function () use ($payment, $reason): Payment {
            foreach ($payment->allocations as $allocation) {
                $invoice = $allocation->invoice;
                $allocation->delete();
                $invoice?->recalculate();
            }

            $payment->update([
                'status' => Payment::STATUS_REVERSED,
                'notes' => $reason
                    ? trim(($payment->notes ?? '') . "\nReversed: {$reason}")
                    : $payment->notes,
            ]);

            return $payment->fresh()->load([
                'student:id,admission_number,user_id',
                'student.user:id,first_name,last_name',
                'financialAccount:id,name,account_type',
                'paymentMethod:id,type,name',
                'allocations.invoice:id,invoice_number,total,balance,status',
            ]);
        });
    }

    public function delete(Payment $payment): void
    {
        if ($payment->status !== Payment::STATUS_PENDING) {
            throw new \DomainException(
                'Only pending payments can be deleted. Reverse completed payments instead.'
            );
        }

        $payment->delete();
    }

    public function loadForShow(Payment $payment): Payment
    {
        return $payment->load([
            'student:id,admission_number,user_id',
            'student.user:id,first_name,last_name',
            'financialAccount:id,name,account_type',
            'paymentMethod:id,type,name',
            'allocations.invoice:id,invoice_number,total,balance,status,due_date',
            'credits:id,payment_id,credit_number,amount,balance,currency',
            'receiver:id,name',
        ])->loadSum('allocations as allocated_amount', 'amount');
    }

    public function loadForReceipt(Payment $payment): Payment
    {
        return $payment->load([
            'student:id,admission_number,user_id',
            'student.user:id,first_name,last_name',
            'financialAccount:id,name,account_type',
            'paymentMethod:id,type,name',
            'allocations.invoice:id,invoice_number,total,balance',
            'receiver:id,name',
        ]);
    }

    /** @return array<string, mixed> */
    public function formOptions(): array
    {
        $students = Student::query()
            ->with('user:id,first_name,last_name')
            ->orderBy('admission_number')
            ->get(['id', 'admission_number', 'user_id'])
            ->map(fn($s): array => [
                'value' => $s->id,
                'label' => trim("{$s->admission_number} — {$s->user?->first_name} {$s->user?->last_name}"),
            ])
            ->all();

        $financialAccounts = FinancialAccount::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'account_type'])
            ->map(fn($a): array => [
                'value' => $a->id,
                'label' => "{$a->name} ({$a->account_type})",
            ])
            ->all();

        $paymentMethods = PaymentMethod::query()
            ->active()
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get(['id', 'type', 'name', 'is_default'])
            ->map(fn($m): array => [
                'value' => $m->id,
                'label' => $m->name,
                'type' => $m->type,
                'is_default' => $m->is_default,
            ])
            ->all();

        $openInvoices = FeeInvoice::query()
            ->whereIn('status', ['issued', 'partially_paid'])
            ->where('balance', '>', 0)
            ->orderByRaw('due_date IS NULL, due_date ASC')
            ->orderBy('invoice_date')
            ->get(['id', 'student_id', 'invoice_number', 'balance', 'due_date'])
            ->groupBy('student_id')
            ->map(fn($group): array => $group->map(fn($inv): array => [
                'id' => $inv->id,
                'invoice_number' => $inv->invoice_number,
                'balance' => (float) $inv->balance,
                'due_date' => $inv->due_date?->toDateString(),
            ])->all())
            ->all();

        return [
            'students' => $students,
            'financial_accounts' => $financialAccounts,
            'payment_methods' => $paymentMethods,
            'currencies' => Currency::options(),
            'open_invoices_by_student' => $openInvoices,
        ];
    }

    /* ------------------------------------------------------------------ */
    /* Internals                                                          */
    /* ------------------------------------------------------------------ */

    private function filteredQuery(PaymentFilters $filters): Builder
    {
        return Payment::query()
            ->when($filters->search !== null, function (Builder $q) use ($filters): void {
                $term = '%' . addcslashes($filters->search, '\\%_') . '%';
                $q->where(function (Builder $w) use ($term): void {
                    $w->where('receipt_number', 'like', $term)
                        ->orWhere('reference_number', 'like', $term)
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
            ->when($filters->paymentMethodId !== null, fn(Builder $q) => $q->where('payment_method_id', $filters->paymentMethodId))
            ->when($filters->studentId !== null, fn(Builder $q) => $q->where('student_id', $filters->studentId))
            ->when($filters->financialAccountId !== null, fn(Builder $q) => $q->where('financial_account_id', $filters->financialAccountId));
    }

    private function applyAllocationStrategy(Payment $payment, array $data): void
    {
        $mode = (string) ($data['allocation_mode'] ?? 'auto');
        $rows = $mode === 'manual' ? ($data['allocations'] ?? []) : [];

        if ($mode === 'manual' && !empty($rows)) {
            $this->applyManualAllocations($payment, $rows, auth()->id());
        } else {
            $payment->allocateToInvoices(auth()->id());
        }
    }

    /** @param array<int, array<string, mixed>> $rows */
    private function applyManualAllocations(Payment $payment, array $rows, ?int $userId): void
    {
        $merged = [];
        foreach ($rows as $row) {
            $invoiceId = (int) ($row['fee_invoice_id'] ?? 0);
            $amount = round((float) ($row['amount'] ?? 0), 2);
            if ($invoiceId <= 0 || $amount <= 0) {
                continue;
            }
            $merged[$invoiceId] = round(($merged[$invoiceId] ?? 0.0) + $amount, 2);
        }

        if (empty($merged)) {
            return;
        }

        $paymentAmount = round((float) $payment->amount, 2);
        if (round(array_sum($merged), 2) > $paymentAmount + 0.009) {
            throw new \DomainException('Total allocated amount cannot exceed the payment amount.');
        }

        $remaining = $paymentAmount;

        foreach ($merged as $invoiceId => $requested) {
            if ($remaining <= 0) {
                break;
            }

            $invoice = FeeInvoice::query()
                ->where('student_id', $payment->student_id)
                ->lockForUpdate()
                ->findOrFail($invoiceId);

            $invoiceBalance = round((float) $invoice->balance, 2);
            if ($invoiceBalance <= 0) {
                throw new \DomainException("Invoice {$invoice->invoice_number} has no outstanding balance.");
            }
            if ($requested > $invoiceBalance + 0.009) {
                throw new \DomainException("Allocation for invoice {$invoice->invoice_number} exceeds its balance.");
            }

            $applyAmount = min($requested, $remaining, $invoiceBalance);

            PaymentAllocation::query()->create([
                'payment_id' => $payment->id,
                'fee_invoice_id' => $invoice->id,
                'amount' => $applyAmount,
                'allocated_at' => now(),
                'allocated_by' => $userId,
            ]);

            $invoice->recalculate();
            $remaining = round(max(0.0, $remaining - $applyAmount), 2);
        }
    }

    private function dispatchStkPush(Payment $payment, string $phone): void
    {
        // Plug your M-Pesa STK Push service here:
        // app(\App\Services\Tenant\Finance\MpesaStkService::class)->push($payment, $phone);
    }

    private function generateReceiptNumber(): string
    {
        $prefix = 'RCPT-' . now()->format('Ymd') . '-';
        $last = Payment::query()
            ->where('receipt_number', 'like', $prefix . '%')
            ->orderByDesc('receipt_number')
            ->lockForUpdate()
            ->value('receipt_number');

        $seq = 1;
        if ($last && preg_match('/(\d+)$/', (string) $last, $m)) {
            $seq = ((int) $m[1]) + 1;
        }

        return $prefix . str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
    }

    private function resolveReference(array $data): ?string
    {
        $explicit = trim((string) ($data['reference_number'] ?? ''));
        if ($explicit !== '') {
            return $explicit;
        }

        foreach (['phone', 'cheque_number', 'account_number'] as $field) {
            $value = trim((string) ($data[$field] ?? ''));
            if ($value !== '') {
                return $value;
            }
        }

        return null;
    }
}