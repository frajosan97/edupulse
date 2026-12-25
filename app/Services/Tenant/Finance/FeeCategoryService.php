<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\FeeCategoryFilters;
use App\Models\FeeCategory;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

class FeeCategoryService
{
    public function paginate(FeeCategoryFilters $filters): LengthAwarePaginator
    {
        return $this->filteredQuery($filters)
            ->orderBy($filters->sort, $filters->dir)
            ->orderBy('id')
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    public function create(array $data): FeeCategory
    {
        return FeeCategory::query()->create([
            'name' => $data['name'],
            'code' => $data['code'] ?? Str::upper(Str::slug($data['name'], '_')),
            'description' => $data['description'] ?? null,
            'is_active' => $data['is_active'] ?? true,
        ]);
    }

    public function update(FeeCategory $category, array $data): FeeCategory
    {
        $category->update([
            'name' => $data['name'],
            'description' => $data['description'] ?? null,
            'is_active' => $data['is_active'] ?? $category->is_active,
        ]);

        return $category->fresh();
    }

    public function delete(FeeCategory $category): void
    {
        if ($category->structureItems()->exists() || $category->invoiceItems()->exists()) {
            throw new \DomainException(
                'Fee category is in use and cannot be deleted.'
            );
        }

        $category->delete();
    }

    /* ------------------------------------------------------------------ */
    /* Internals                                                          */
    /* ------------------------------------------------------------------ */

    private function filteredQuery(FeeCategoryFilters $filters): Builder
    {
        return FeeCategory::query()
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