<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Models\ChartOfAccount;
use App\Models\JournalEntryLine;

class TrialBalanceService
{
    /**
     * @param  array<string, mixed>  $filters
     * @return array{
     *     rows: array<int, array<string, mixed>>,
     *     totals: array{debit: float, credit: float, balanced: bool},
     *     as_of: string
     * }
     */
    public function generate(array $filters): array
    {
        $asOf = $filters['as_of'] ?? now()->toDateString();

        $accounts = ChartOfAccount::query()
            ->where('is_active', true)
            ->orderBy('account_code')
            ->get();

        $rows = [];
        $totalDebit = 0.0;
        $totalCredit = 0.0;

        foreach ($accounts as $account) {
            $lineQuery = JournalEntryLine::query()
                ->where('chart_account_id', $account->id)
                ->whereHas('journalEntry', fn($q) =>
                    $q->where('status', 'posted')->where('entry_date', '<=', $asOf));

            $debit = (float) (clone $lineQuery)->sum('debit');
            $credit = (float) (clone $lineQuery)->sum('credit');
            $balance = $debit - $credit;

            if ($debit === 0.0 && $credit === 0.0)
                continue;

            $rows[] = [
                'account_code' => $account->account_code,
                'account_name' => $account->name,
                'account_type' => $account->account_type,
                'debit' => $debit,
                'credit' => $credit,
                'balance' => $balance,
                'balance_side' => $balance >= 0 ? 'debit' : 'credit',
                'balance_absolute' => abs($balance),
            ];

            $totalDebit += $debit;
            $totalCredit += $credit;
        }

        return [
            'rows' => $rows,
            'totals' => [
                'debit' => $totalDebit,
                'credit' => $totalCredit,
                'balanced' => abs($totalDebit - $totalCredit) < 0.01,
            ],
            'as_of' => $asOf,
        ];
    }
}