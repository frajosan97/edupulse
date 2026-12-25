<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\JournalEntryFilters;
use App\Models\ChartOfAccount;
use App\Models\JournalEntry;
use App\Models\JournalEntryLine;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class JournalEntryService
{
    public function paginate(JournalEntryFilters $filters): LengthAwarePaginator
    {
        return JournalEntry::query()
            ->with([
                'poster:id,name',
                'lines.chartAccount:id,account_code,name,account_type',
            ])
            ->when($filters->search !== null, fn($q) => $q->where(fn($w) =>
                $w->where('entry_number', 'like', '%' . $filters->search . '%')
                    ->orWhere('description', 'like', '%' . $filters->search . '%')))
            ->when($filters->status !== null, fn($q) => $q->where('status', $filters->status))
            ->when($filters->academicYearId !== null, fn($q) => $q->where('academic_year_id', $filters->academicYearId))
            ->when($filters->academicPeriodId !== null, fn($q) => $q->where('academic_period_id', $filters->academicPeriodId))
            ->when($filters->dateFrom !== null, fn($q) => $q->whereDate('entry_date', '>=', $filters->dateFrom))
            ->when($filters->dateTo !== null, fn($q) => $q->whereDate('entry_date', '<=', $filters->dateTo))
            ->orderBy($filters->sort, $filters->dir)
            ->orderByDesc('id')
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    public function loadForShow(JournalEntry $entry): JournalEntry
    {
        return $entry->load([
            'poster:id,name',
            'lines.chartAccount:id,account_code,name,account_type',
        ]);
    }

    public function loadForEdit(JournalEntry $entry): JournalEntry
    {
        return $entry->load([
            'lines.chartAccount:id,account_code,name,account_type',
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): JournalEntry
    {
        return DB::transaction(function () use ($data): JournalEntry {
            $entry = JournalEntry::query()->create([
                'academic_year_id' => $data['academic_year_id'] ?? null,
                'academic_period_id' => $data['academic_period_id'] ?? null,
                'entry_date' => $data['entry_date'],
                'description' => $data['description'],
                'source_type' => $data['source_type'] ?? 'manual',
                'source_id' => $data['source_id'] ?? null,
                'status' => 'draft',
                'posted_by' => null,
                'posted_at' => null,
                'remarks' => $data['remarks'] ?? null,
            ]);

            $this->syncLines($entry, $data['lines'] ?? []);

            return $entry->fresh()->load([
                'poster:id,name',
                'lines.chartAccount:id,account_code,name,account_type',
            ]);
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(JournalEntry $entry, array $data): JournalEntry
    {
        if ($entry->status !== 'draft') {
            throw new \DomainException('Only draft journal entries can be edited.');
        }

        return DB::transaction(function () use ($entry, $data): JournalEntry {
            $entry->update([
                'academic_year_id' => $data['academic_year_id'] ?? $entry->academic_year_id,
                'academic_period_id' => $data['academic_period_id'] ?? $entry->academic_period_id,
                'entry_date' => $data['entry_date'],
                'description' => $data['description'],
                'source_type' => $data['source_type'] ?? $entry->source_type,
                'source_id' => $data['source_id'] ?? $entry->source_id,
                'remarks' => $data['remarks'] ?? null,
            ]);

            if (array_key_exists('lines', $data)) {
                $this->syncLines($entry, $data['lines']);
            }

            return $entry->fresh()->load([
                'poster:id,name',
                'lines.chartAccount:id,account_code,name,account_type',
            ]);
        });
    }

    public function post(JournalEntry $entry): JournalEntry
    {
        if ($entry->status === 'posted') {
            throw new \DomainException('Journal entry is already posted.');
        }

        if ($entry->status === 'reversed') {
            throw new \DomainException('Reversed entries cannot be posted.');
        }

        if ($entry->lines()->count() === 0) {
            throw new \DomainException('Journal entry has no lines and cannot be posted.');
        }

        if (!$entry->isBalanced()) {
            throw new \DomainException('Journal entry is not balanced (total debit must equal total credit).');
        }

        $entry->update([
            'status' => 'posted',
            'posted_by' => auth()->id(),
            'posted_at' => now(),
        ]);

        return $entry->fresh()->load([
            'poster:id,name',
            'lines.chartAccount:id,account_code,name,account_type',
        ]);
    }

    public function reverse(JournalEntry $entry): JournalEntry
    {
        if ($entry->status !== 'posted') {
            throw new \DomainException('Only posted entries can be reversed.');
        }

        return DB::transaction(function () use ($entry): JournalEntry {
            // Mark original as reversed
            $entry->update([
                'status' => 'reversed',
                'reversed_by' => $entry->id,
            ]);

            // Create the reversing entry with flipped debit/credit
            $reversal = JournalEntry::query()->create([
                'academic_year_id' => $entry->academic_year_id,
                'academic_period_id' => $entry->academic_period_id,
                'entry_date' => now()->toDateString(),
                'description' => 'Reversal of ' . $entry->entry_number . ' — ' . $entry->description,
                'source_type' => $entry->source_type,
                'source_id' => $entry->source_id,
                'status' => 'posted',
                'posted_by' => auth()->id(),
                'posted_at' => now(),
                'remarks' => 'Auto-generated reversal of ' . $entry->entry_number,
            ]);

            foreach ($entry->lines as $line) {
                JournalEntryLine::query()->create([
                    'journal_entry_id' => $reversal->id,
                    'chart_account_id' => $line->chart_account_id,
                    'description' => $line->description,
                    'debit' => $line->credit,
                    'credit' => $line->debit,
                    'line_order' => $line->line_order,
                ]);
            }

            return $reversal->fresh()->load([
                'poster:id,name',
                'lines.chartAccount:id,account_code,name,account_type',
            ]);
        });
    }

    public function delete(JournalEntry $entry): void
    {
        if ($entry->status === 'posted') {
            throw new \DomainException('Posted journal entries cannot be deleted. Reverse them instead.');
        }

        if ($entry->status === 'reversed') {
            throw new \DomainException('Reversed journal entries cannot be deleted.');
        }

        $entry->delete();
    }

    /**
     * @return array{debit: float, credit: float, is_balanced: bool}
     */
    public function totals(JournalEntry $entry): array
    {
        $lines = $entry->lines()->get(['debit', 'credit']);

        $debit = (float) $lines->sum('debit');
        $credit = (float) $lines->sum('credit');

        return [
            'debit' => $debit,
            'credit' => $credit,
            'is_balanced' => round($debit, 2) === round($credit, 2),
        ];
    }

    /**
     * @return array{
     *     chart_accounts: array<int, array{value: int, label: string}>,
     *     source_types: array<int, array{value: string, label: string}>,
     *     statuses: array<int, array{value: string, label: string}>
     * }
     */
    public function formOptions(): array
    {
        return [
            'chart_accounts' => ChartOfAccount::query()
                ->where('is_active', true)
                ->orderBy('account_code')
                ->get(['id', 'account_code', 'name'])
                ->map(fn($a): array => [
                    'value' => $a->id,
                    'label' => "{$a->account_code} — {$a->name}",
                ])
                ->all(),
            'source_types' => collect(['manual', 'invoice', 'payment', 'expense', 'refund', 'credit'])
                ->map(fn($t): array => [
                    'value' => $t,
                    'label' => ucwords(str_replace('_', ' ', $t)),
                ])
                ->all(),
            'statuses' => collect(['draft', 'posted', 'reversed'])
                ->map(fn($s): array => [
                    'value' => $s,
                    'label' => ucfirst($s),
                ])
                ->all(),
        ];
    }

    /**
     * Replace all lines on a journal entry with the provided set.
     *
     * @param  array<int, array{chart_account_id: int|string, description?: string|null, debit?: float|string|null, credit?: float|string|null, line_order?: int|null}>  $lines
     */
    private function syncLines(JournalEntry $entry, array $lines): void
    {
        $entry->lines()->delete();

        $order = 0;
        foreach ($lines as $line) {
            JournalEntryLine::query()->create([
                'journal_entry_id' => $entry->id,
                'chart_account_id' => (int) $line['chart_account_id'],
                'description' => $line['description'] ?? null,
                'debit' => (float) ($line['debit'] ?? 0),
                'credit' => (float) ($line['credit'] ?? 0),
                'line_order' => $line['line_order'] ?? ++$order,
            ]);
        }
    }
}