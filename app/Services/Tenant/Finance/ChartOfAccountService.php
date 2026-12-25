<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\ChartOfAccountFilters;
use App\Models\ChartOfAccount;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

class ChartOfAccountService
{
    public function paginate(ChartOfAccountFilters $filters): LengthAwarePaginator
    {
        return $this->filteredQuery($filters)
            ->with(['parent:id,account_code,name'])
            ->orderBy($filters->sort, $filters->dir)
            ->orderBy('id')
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    public function create(array $data): ChartOfAccount
    {
        return ChartOfAccount::query()->create([
            'parent_id' => $data['parent_id'] ?? null,
            'account_code' => $data['account_code'],
            'name' => $data['name'],
            'account_type' => $data['account_type'],
            'description' => $data['description'] ?? null,
            'is_system_account' => false,
            'is_active' => $data['is_active'] ?? true,
        ]);
    }

    public function update(ChartOfAccount $account, array $data): ChartOfAccount
    {
        if ($account->is_system_account) {
            throw new \DomainException('System accounts cannot be modified.');
        }

        if (!empty($data['parent_id']) && (int) $data['parent_id'] === $account->id) {
            throw new \DomainException('An account cannot be its own parent.');
        }

        $account->update([
            'parent_id' => $data['parent_id'] ?? null,
            'name' => $data['name'],
            'account_type' => $data['account_type'],
            'description' => $data['description'] ?? null,
            'is_active' => $data['is_active'] ?? $account->is_active,
        ]);

        return $account->fresh();
    }

    public function delete(ChartOfAccount $account): void
    {
        if ($account->is_system_account) {
            throw new \DomainException('System accounts cannot be deleted.');
        }

        if ($account->journalLines()->exists()) {
            throw new \DomainException('Account has journal lines and cannot be deleted.');
        }

        if ($account->children()->exists()) {
            throw new \DomainException('Account has children and cannot be deleted.');
        }

        $account->delete();
    }

    public function balance(ChartOfAccount $account): float
    {
        return $account->currentBalance();
    }

    public function loadForShow(ChartOfAccount $account): ChartOfAccount
    {
        return $account->load(['parent', 'children']);
    }

    /** @return array<string, mixed> */
    public function formOptions(): array
    {
        return [
            'parent_accounts' => ChartOfAccount::query()
                ->whereNull('parent_id')
                ->orderBy('account_code')
                ->get(['id', 'account_code', 'name'])
                ->map(fn($a): array => [
                    'value' => $a->id,
                    'label' => "{$a->account_code} — {$a->name}",
                ])
                ->all(),
        ];
    }

    /* ------------------------------------------------------------------ */
    /* Internals                                                          */
    /* ------------------------------------------------------------------ */

    private function filteredQuery(ChartOfAccountFilters $filters): Builder
    {
        return ChartOfAccount::query()
            ->when($filters->search !== null, function (Builder $q) use ($filters): void {
                $term = '%' . addcslashes($filters->search, '\\%_') . '%';
                $q->where(function (Builder $w) use ($term): void {
                    $w->where('name', 'like', $term)
                        ->orWhere('account_code', 'like', $term);
                });
            })
            ->when($filters->accountType !== null, fn(Builder $q) => $q->where('account_type', $filters->accountType))
            ->when($filters->isActive !== null, fn(Builder $q) => $q->where('is_active', $filters->isActive));
    }
}