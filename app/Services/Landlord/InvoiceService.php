<?php

declare(strict_types=1);

namespace App\Services\Landlord;

use App\Exceptions\Landlord\DomainException;
use App\Models\Landlord\Invoice;
use App\Models\Landlord\Tenant;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class InvoiceService
{
    /**
     * @param array{
     *   tenant_id:string,
     *   invoice_date:string,
     *   due_date:string,
     *   currency?:string,
     *   discount?:float,
     *   tax?:float,
     *   notes?:?string,
     *   items: array<int, array{module_id:int, description:string, quantity:int, unit_price:float}>
     * } $data
     */
    public function createForTenant(Tenant $tenant, array $data): Invoice
    {
        if ($tenant->status === 'cancelled') {
            throw DomainException::cannotDelete(
                'Cannot issue invoices for a cancelled tenant.'
            );
        }

        return DB::transaction(function () use ($tenant, $data): Invoice {
            $subtotal = $this->subtotal($data['items']);
            $discount = (float) ($data['discount'] ?? 0);
            $tax = (float) ($data['tax'] ?? 0);

            $invoice = Invoice::create([
                'tenant_id' => $tenant->id,
                'invoice_number' => $this->nextInvoiceNumber(),
                'invoice_date' => $data['invoice_date'],
                'due_date' => $data['due_date'],
                'currency' => $data['currency'] ?? 'KES',
                'subtotal' => $subtotal,
                'discount' => $discount,
                'tax' => $tax,
                'total' => max(0, $subtotal - $discount + $tax),
                'status' => 'draft',
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($data['items'] as $item) {
                $invoice->items()->create([
                    'module_id' => $item['module_id'],
                    'description' => $item['description'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'total' => $item['quantity'] * $item['unit_price'],
                ]);
            }

            return $invoice->load('items');
        });
    }

    public function issue(Invoice $invoice): Invoice
    {
        if ($invoice->status !== 'draft') {
            throw DomainException::invalidTransition($invoice->status, 'issued');
        }

        return DB::transaction(function () use ($invoice): Invoice {
            $invoice->update(['status' => 'issued']);

            return $invoice->fresh();
        });
    }

    public function update(Invoice $invoice, array $data): Invoice
    {
        if (in_array($invoice->status, ['paid', 'cancelled'], true)) {
            throw DomainException::cannotDelete(
                "Invoice in [{$invoice->status}] state is immutable."
            );
        }

        return DB::transaction(function () use ($invoice, $data): Invoice {
            $invoice->update($data);

            return $invoice->fresh();
        });
    }

    public function cancel(Invoice $invoice): Invoice
    {
        if (in_array($invoice->status, ['paid', 'cancelled'], true)) {
            throw DomainException::invalidTransition($invoice->status, 'cancelled');
        }

        return DB::transaction(function () use ($invoice): Invoice {
            $invoice->update(['status' => 'cancelled']);

            return $invoice->fresh();
        });
    }

    public function reconcile(Invoice $invoice): Invoice
    {
        $paid = (float) $invoice->payments()
            ->where('status', 'completed')
            ->sum('amount');

        $status = match (true) {
            $invoice->status === 'cancelled' => 'cancelled',
            $paid <= 0 => $invoice->status === 'draft' ? 'draft' : 'issued',
            $paid < (float) $invoice->total => 'partially_paid',
            default => 'paid',
        };

        if ($status !== $invoice->status) {
            $invoice->update(['status' => $status]);
        }

        return $invoice->fresh();
    }

    /* ---------------------------------------------------------------------
     | Internals
     | ------------------------------------------------------------------ */

    private function subtotal(array $items): float
    {
        return array_reduce(
            $items,
            fn(float $carry, array $item) => $carry + ($item['quantity'] * $item['unit_price']),
            0.0
        );
    }

    private function nextInvoiceNumber(): string
    {
        $year = Carbon::now()->format('Y');
        $sequence = Invoice::whereYear('created_at', $year)->count() + 1;

        return sprintf('INV-%s-%05d', $year, $sequence);
    }
}