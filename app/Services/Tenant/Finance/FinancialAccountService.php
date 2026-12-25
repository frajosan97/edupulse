<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\FinancialAccountFilters;
use App\Enums\Currency;
use App\Models\ChartOfAccount;
use App\Models\FinancialAccount;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class FinancialAccountService
{
    public function paginate(FinancialAccountFilters $filters): LengthAwarePaginator
    {
        return $this->filteredQuery($filters)
            ->with('chartAccount:id,account_code,name')
            ->orderBy($filters->sort, $filters->dir)
            ->orderBy('id')
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    public function create(array $data): FinancialAccount
    {
        return DB::transaction(function () use ($data): FinancialAccount {
            $isDefault = (bool) ($data['is_default'] ?? false);

            if ($isDefault) {
                FinancialAccount::query()->update(['is_default' => false]);
            }

            return FinancialAccount::query()->create([
                'chart_account_id' => (int) $data['chart_account_id'],
                'name' => $data['name'],
                'account_type' => $data['account_type'],
                'provider' => $data['provider'] ?? null,
                'account_number' => $data['account_number'] ?? null,
                'branch' => $data['branch'] ?? null,
                'currency' => $data['currency'],
                'is_default' => $isDefault,
                'is_active' => (bool) ($data['is_active'] ?? true),
                'description' => $data['description'] ?? null,
            ]);
        });
    }

    public function update(FinancialAccount $account, array $data): FinancialAccount
    {
        return DB::transaction(function () use ($account, $data): FinancialAccount {
            $account->update([
                'chart_account_id' => (int) $data['chart_account_id'],
                'name' => $data['name'],
                'account_type' => $data['account_type'],
                'provider' => $data['provider'] ?? null,
                'account_number' => $data['account_number'] ?? null,
                'branch' => $data['branch'] ?? null,
                'currency' => $data['currency'],
                'is_active' => (bool) ($data['is_active'] ?? $account->is_active),
                'description' => $data['description'] ?? null,
            ]);

            return $account->fresh();
        });
    }

    public function setDefault(FinancialAccount $account): FinancialAccount
    {
        return DB::transaction(function () use ($account): FinancialAccount {
            FinancialAccount::query()->update(['is_default' => false]);
            $account->update(['is_default' => true]);

            return $account->fresh();
        });
    }

    public function delete(FinancialAccount $account): void
    {
        if (
            $account->payments()->exists()
            || $account->expensePayments()->exists()
            || $account->refunds()->exists()
        ) {
            throw new \DomainException('Account has transactions and cannot be deleted.');
        }

        $account->delete();
    }

    public function loadForShow(FinancialAccount $account): FinancialAccount
    {
        return $account->load('chartAccount:id,account_code,name');
    }

    /** @return array<string, mixed> */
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

            'currencies' => Currency::options(),

            'account_types' => [
                ['value' => 'cash', 'label' => 'Cash'],
                ['value' => 'bank', 'label' => 'Bank'],
                ['value' => 'mobile_money', 'label' => 'Mobile Money'],
            ],
        ];
    }

    /* ------------------------------------------------------------------ */
    /* Internals                                                          */
    /* ------------------------------------------------------------------ */

    private function filteredQuery(FinancialAccountFilters $filters): Builder
    {
        return FinancialAccount::query()
            ->when($filters->search !== null, function (Builder $q) use ($filters): void {
                $term = '%' . addcslashes($filters->search, '\\%_') . '%';
                $q->where(function (Builder $w) use ($term): void {
                    $w->where('name', 'like', $term)
                        ->orWhere('account_number', 'like', $term)
                        ->orWhere('provider', 'like', $term);
                });
            })
            ->when($filters->accountType !== null, fn(Builder $q) => $q->where('account_type', $filters->accountType))
            ->when($filters->isActive !== null, fn(Builder $q) => $q->where('is_active', $filters->isActive));
    }
}