<?php

declare(strict_types=1);

namespace App\Services\Landlord;

use App\Exceptions\Landlord\PaymentException;
use App\Models\Landlord\Invoice;
use App\Models\Landlord\Payment;
use Illuminate\Support\Facades\DB;

class PaymentService
{
    public function __construct(
        private readonly InvoiceService $invoices,
    ) {
    }

    /**
     * @param array{
     *   invoice_id:int,
     *   payment_method_id?:?int,
     *   amount:float,
     *   payment_date:string,
     *   payment_details?:?array<string,mixed>,
     *   notes?:?string
     * } $data
     */
    public function record(array $data): Payment
    {
        return DB::transaction(function () use ($data): Payment {
            $invoice = Invoice::lockForUpdate()->findOrFail($data['invoice_id']);

            if ($invoice->status === 'cancelled') {
                throw PaymentException::cannotRecord(
                    'invoice is cancelled.'
                );
            }

            $outstanding = (float) $invoice->total - (float) $invoice->payments()
                ->where('status', 'completed')
                ->sum('amount');

            if (round((float) $data['amount'], 2) > round($outstanding, 2) + 0.001) {
                throw PaymentException::exceedsOutstanding($outstanding);
            }

            $payment = Payment::create([
                ...$data,
                'payment_details' => $data['payment_details'] ?? null,
                'status' => 'pending',
            ]);

            return $payment->fresh();
        });
    }

    public function markCompleted(Payment $payment): Payment
    {
        return $this->transition($payment, 'pending', 'completed');
    }

    public function markFailed(Payment $payment): Payment
    {
        return $this->transition($payment, 'pending', 'failed');
    }

    public function refund(Payment $payment): Payment
    {
        return $this->transition($payment, 'completed', 'refunded');
    }

    public function update(Payment $payment, array $data): Payment
    {
        if ($payment->status !== 'pending') {
            throw PaymentException::onlyPendingEditable();
        }

        return DB::transaction(function () use ($payment, $data): Payment {
            $payment->update($data);

            return $payment->fresh();
        });
    }

    private function transition(
        Payment $payment,
        string $from,
        string $to,
    ): Payment {
        if ($payment->status !== $from) {
            throw PaymentException::invalidTransition($payment->status, $to);
        }

        return DB::transaction(function () use ($payment, $to): Payment {
            $payment->update(['status' => $to]);
            $this->invoices->reconcile($payment->invoice);

            return $payment->fresh();
        });
    }
}