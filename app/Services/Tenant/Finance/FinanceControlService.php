<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Models\FinancialAccount;
use App\Models\JournalEntry;
use App\Models\Payment;
use Illuminate\Support\Facades\DB;

class FinanceControlService
{
    /**
     * Reconciliation overview — for each financial account, compare
     * recorded payments vs. journal ledger balance.
     */
    public function reconciliation(): array
    {
        $accounts = FinancialAccount::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        return $accounts->map(function ($account): array {
            $paymentsTotal = (float) Payment::query()
                ->where('financial_account_id', $account->id)
                ->where('status', 'completed')
                ->sum('amount');

            $ledgerBalance = (float) DB::table('journal_entry_lines')
                ->join('journal_entries', 'journal_entries.id', '=', 'journal_entry_lines.journal_entry_id')
                ->where('journal_entries.status', 'posted')
                ->where('journal_entry_lines.chart_account_id', $account->chart_account_id)
                ->selectRaw('COALESCE(SUM(journal_entry_lines.debit - journal_entry_lines.credit), 0) as balance')
                ->value('balance');

            return [
                'id' => $account->id,
                'name' => $account->name,
                'account_type' => $account->account_type,
                'currency' => $account->currency,
                'payments_total' => $paymentsTotal,
                'ledger_balance' => $ledgerBalance,
                'difference' => $paymentsTotal - $ledgerBalance,
                'reconciled' => abs($paymentsTotal - $ledgerBalance) < 0.01,
            ];
        })->all();
    }

    public function periodCloseStatus(): array
    {
        $openEntries = JournalEntry::query()->where('status', 'draft')->count();
        $postedEntries = JournalEntry::query()->where('status', 'posted')->count();
        $lastPosted = JournalEntry::query()
            ->where('status', 'posted')
            ->orderByDesc('entry_date')
            ->value('entry_date');

        return [
            'draft_entries' => $openEntries,
            'posted_entries' => $postedEntries,
            'last_posted_date' => $lastPosted,
            'ready_to_close' => $openEntries === 0,
        ];
    }

    public function yearEndStatus(): array
    {
        $currentYear = (int) now()->year;
        $unclosedYears = JournalEntry::query()
            ->where('status', 'posted')
            ->whereYear('entry_date', '<', $currentYear)
            ->selectRaw('YEAR(entry_date) as year')
            ->distinct()
            ->pluck('year')
            ->all();

        return [
            'current_year' => $currentYear,
            'unclosed_years' => $unclosedYears,
            'ready_to_close' => empty($unclosedYears),
        ];
    }
}