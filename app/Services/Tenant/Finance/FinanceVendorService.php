<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\FinanceVendorFilters;
use App\Models\FinanceVendor;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;

class FinanceVendorService
{
    public function paginate(FinanceVendorFilters $filters): LengthAwarePaginator
    {
        return $this->filteredQuery($filters)
            ->orderBy($filters->sort, $filters->dir)
            ->orderBy('id')
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    public function create(array $data): FinanceVendor
    {
        return FinanceVendor::query()->create([
            'name' => $data['name'],
            'code' => $data['code'] ?? Str::upper(Str::slug($data['name'], '_')),
            'contact_person' => $data['contact_person'] ?? null,
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'tax_number' => $data['tax_number'] ?? null,
            'address' => $data['address'] ?? null,
            'is_active' => $data['is_active'] ?? true,
        ]);
    }

    public function update(FinanceVendor $vendor, array $data): FinanceVendor
    {
        $vendor->update([
            'name' => $data['name'],
            'contact_person' => $data['contact_person'] ?? null,
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'tax_number' => $data['tax_number'] ?? null,
            'address' => $data['address'] ?? null,
            'is_active' => $data['is_active'] ?? $vendor->is_active,
        ]);

        return $vendor->fresh();
    }

    public function delete(FinanceVendor $vendor): void
    {
        if ($vendor->expenses()->exists()) {
            throw new \DomainException(
                'Supplier has expenses and cannot be deleted. Set it inactive instead.'
            );
        }

        $vendor->delete();
    }

    public function loadForShow(FinanceVendor $vendor): FinanceVendor
    {
        return $vendor->loadCount('expenses');
    }

    private function filteredQuery(FinanceVendorFilters $filters): Builder
    {
        return FinanceVendor::query()
            ->when($filters->search !== null, function (Builder $q) use ($filters): void {
                $term = '%' . addcslashes($filters->search, '\\%_') . '%';
                $q->where(function (Builder $w) use ($term): void {
                    $w->where('name', 'like', $term)
                        ->orWhere('code', 'like', $term)
                        ->orWhere('email', 'like', $term)
                        ->orWhere('phone', 'like', $term);
                });
            })
            ->when($filters->isActive !== null, fn(Builder $q) => $q->where('is_active', $filters->isActive));
    }
}