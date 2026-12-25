<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\ExpenseCategoryFilters;
use App\Models\ChartOfAccount;
use App\Models\ExpenseCategory;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

class ExpenseCategoryService
{
    public function paginate(ExpenseCategoryFilters $filters): LengthAwarePaginator
    {
        return $this->filteredQuery($filters)
            ->with('chartAccount:id,account_code,name')
            ->orderBy($filters->sort, $filters->dir)
            ->orderBy('id')
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    public function create(array $data): ExpenseCategory
    {
        return ExpenseCategory::query()->create([
            'name' => $data['name'],
            'code' => $data['code'] ?? Str::upper(Str::slug($data['name'], '_')),
            'chart_account_id' => (int) $data['chart_account_id'],
            'description' => $data['description'] ?? null,
            'is_active' => $data['is_active'] ?? true,
        ]);
    }

    public function update(ExpenseCategory $category, array $data): ExpenseCategory
    {
        $category->update([
            'name' => $data['name'],
            'chart_account_id' => (int) $data['chart_account_id'],
            'description' => $data['description'] ?? null,
            'is_active' => $data['is_active'] ?? $category->is_active,
        ]);

        return $category->fresh();
    }

    public function delete(ExpenseCategory $category): void
    {
        if ($category->expenses()->exists()) {
            throw new \DomainException(
                'Expense category has expenses and cannot be deleted.'
            );
        }

        $category->delete();
    }

    public function loadForEdit(ExpenseCategory $category): ExpenseCategory
    {
        return $category->load('chartAccount:id,account_code,name');
    }

    /** @return array<string, mixed> */
    public function formOptions(): array
    {
        return [
            'chart_accounts' => ChartOfAccount::query()
                ->where('is_active', true)
                ->where('account_type', 'expense')
                ->orderBy('account_code')
                ->get(['id', 'account_code', 'name'])
                ->map(fn($a): array => [
                    'value' => $a->id,
                    'label' => "{$a->account_code} — {$a->name}",
                ])
                ->all(),
        ];
    }

    private function filteredQuery(ExpenseCategoryFilters $filters): Builder
    {
        return ExpenseCategory::query()
            ->when($filters->search !== null, function (Builder $q) use ($filters): void {
                $term = '%' . addcslashes($filters->search, '\\%_') . '%';
                $q->where(function (Builder $w) use ($term): void {
                    $w->where('name', 'like', $term)
                        ->orWhere('code', 'like', $term);
                });
            })
            ->when($filters->isActive !== null, fn(Builder $q) => $q->where('is_active', $filters->isActive));
    }
}