<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\GeneralLedgerFilters;
use App\Models\ChartOfAccount;
use App\Models\JournalEntry;
use App\Models\JournalEntryLine;
use Illuminate\Support\Facades\DB;

class GeneralLedgerService
{
    /**
     * Return ledger entries for one account, ordered by date, with a running balance.
     *
     * @param  array<string, mixed>  $filters
     * @return array{
     *     account: array<string, mixed>,
     *     opening_balance: float,
     *     closing_balance: float,
     *     entries: array<int, array<string, mixed>>
     * }
     */
    public function forAccount(ChartOfAccount $account, array $filters): array
    {
        $from = $filters['from'] ?? null;
        $to = $filters['to'] ?? now()->toDateString();

        $query = JournalEntryLine::query()
            ->with([
                'journalEntry:id,entry_number,entry_date,description,status',
                'journalEntry.poster:id,name',
            ])
            ->where('chart_account_id', $account->id)
            ->whereHas('journalEntry', fn($q) => $q->where('status', 'posted'));

        // Opening balance — sum of posted lines before `from`
        $opening = 0.0;
        if ($from) {
            $opening = (float) JournalEntryLine::query()
                ->where('chart_account_id', $account->id)
                ->whereHas('journalEntry', fn($q) =>
                    $q->where('status', 'posted')->where('entry_date', '<', $from))
                ->sum(DB::raw('debit - credit'));
        }

        // Entries in range
        $rows = (clone $query)
            ->when($from, fn($q) => $q->whereHas('journalEntry', fn($j) =>
                $j->where('entry_date', '>=', $from)))
            ->when($to, fn($q) => $q->whereHas('journalEntry', fn($j) =>
                $j->where('entry_date', '<=', $to)))
            ->orderBy(
                JournalEntry::select('entry_date')
                    ->whereColumn('journal_entries.id', 'journal_entry_lines.journal_entry_id'),
            )
            ->orderBy('id')
            ->get();

        $running = $opening;
        $entries = [];

        foreach ($rows as $line) {
            $running += (float) $line->debit - (float) $line->credit;

            $entries[] = [
                'id' => $line->id,
                'journal_entry_id' => $line->journal_entry_id,
                'entry_number' => $line->journalEntry?->entry_number,
                'entry_date' => $line->journalEntry?->entry_date?->toDateString(),
                'description' => $line->description ?: $line->journalEntry?->description,
                'debit' => (float) $line->debit,
                'credit' => (float) $line->credit,
                'balance' => $running,
                'posted_by' => $line->journalEntry?->poster?->name,
            ];
        }

        return [
            'account' => [
                'id' => $account->id,
                'code' => $account->account_code,
                'name' => $account->name,
                'type' => $account->account_type,
            ],
            'opening_balance' => $opening,
            'closing_balance' => $running,
            'entries' => $entries,
        ];
    }

    /**
     * List accounts with totals (for the ledger index).
     *
     * @param  array<string, mixed>  $filters
     * @return array<int, array<string, mixed>>
     */
    public function accountSummaries(array $filters): array
    {
        $from = $filters['from'] ?? null;
        $to = $filters['to'] ?? now()->toDateString();

        return ChartOfAccount::query()
            ->where('is_active', true)
            ->when(!empty($filters['account_type']), fn($q) => $q->where('account_type', $filters['account_type']))
            ->when(!empty($filters['search']), fn($q) => $q->where(fn($w) =>
                $w->where('name', 'like', '%' . $filters['search'] . '%')
                    ->orWhere('account_code', 'like', '%' . $filters['search'] . '%')))
            ->orderBy('account_code')
            ->get()
            ->map(function ($account) use ($from, $to): array {
                $debit = (float) JournalEntryLine::query()
                    ->where('chart_account_id', $account->id)
                    ->whereHas('journalEntry', fn($q) =>
                        $q->where('status', 'posted')
                            ->when($from, fn($j) => $j->where('entry_date', '>=', $from))
                            ->when($to, fn($j) => $j->where('entry_date', '<=', $to)))
                    ->sum('debit');

                $credit = (float) JournalEntryLine::query()
                    ->where('chart_account_id', $account->id)
                    ->whereHas('journalEntry', fn($q) =>
                        $q->where('status', 'posted')
                            ->when($from, fn($j) => $j->where('entry_date', '>=', $from))
                            ->when($to, fn($j) => $j->where('entry_date', '<=', $to)))
                    ->sum('credit');

                return [
                    'id' => $account->id,
                    'account_code' => $account->account_code,
                    'name' => $account->name,
                    'account_type' => $account->account_type,
                    'debit' => $debit,
                    'credit' => $credit,
                    'balance' => $debit - $credit,
                ];
            })
            ->all();
    }

    /**
     * Form options for the ledger filter bar.
     *
     * @return array{account_types: array<int, array{value: string, label: string}>}
     */
    public function formOptions(): array
    {
        return [
            'account_types' => collect(ChartOfAccount::TYPES)
                ->map(fn(string $t): array => [
                    'value' => $t,
                    'label' => ucfirst($t),
                ])
                ->all(),
        ];
    }
}