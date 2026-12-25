<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Models\Expense;
use App\Models\FeeInvoice;
use App\Models\Payment;
use App\Models\Refund;
use App\Models\StudentCredit;

class ReportsService
{
    /**
     * Dashboard KPIs + summary cards for the Reports index.
     *
     * @param  array<string, mixed>  $filters
     * @return array<string, mixed>
     */
    public function summary(array $filters): array
    {
        $from = $filters['from'] ?? now()->startOfMonth()->toDateString();
        $to = $filters['to'] ?? now()->toDateString();

        $invoiced = (float) FeeInvoice::query()
            ->whereIn('status', ['issued', 'partially_paid', 'paid'])
            ->whereBetween('invoice_date', [$from, $to])
            ->sum('total');

        $collected = (float) Payment::query()
            ->where('status', 'completed')
            ->whereBetween('paid_at', [$from . ' 00:00:00', $to . ' 23:59:59'])
            ->sum('amount');

        $refunded = (float) Refund::query()
            ->where('status', 'processed')
            ->whereBetween('processed_at', [$from . ' 00:00:00', $to . ' 23:59:59'])
            ->sum('amount');

        $expenses = (float) Expense::query()
            ->whereIn('status', ['approved', 'paid'])
            ->whereBetween('expense_date', [$from, $to])
            ->sum('total');

        $outstanding = (float) FeeInvoice::query()
            ->whereIn('status', ['issued', 'partially_paid'])
            ->sum('balance');

        $credits = (float) StudentCredit::query()
            ->whereIn('status', ['available', 'partially_used', 'partially_refunded'])
            ->sum('balance');

        return [
            'period' => ['from' => $from, 'to' => $to],
            'invoiced' => $invoiced,
            'collected' => $collected,
            'refunded' => $refunded,
            'expenses' => $expenses,
            'outstanding' => $outstanding,
            'credits' => $credits,
            'net_collected' => $collected - $refunded,
        ];
    }
}