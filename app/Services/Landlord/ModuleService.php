<?php

declare(strict_types=1);

namespace App\Services\Landlord;

use App\Data\Landlord\ModuleFilters;
use App\Exceptions\Landlord\DomainException;
use App\Models\Landlord\Module;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class ModuleService
{
    public function create(array $data): Module
    {
        $data += [
            'order_number' => 0,
            'icon' => null,
            'description' => null,
            'included_students' => 0,
            'per_student_price' => 0,
            'max_bill_amount' => null,
            'featured' => false,
            'is_active' => true,
            'features' => [],
        ];

        return DB::transaction(
            fn(): Module => Module::create($data) // $fillable filters
        );
    }

    public function update(Module $module, array $data): Module
    {
        return DB::transaction(function () use ($module, $data): Module {
            $module->update($data); // $fillable filters

            return $module->fresh();
        });
    }

    public function toggleStatus(Module $module): Module
    {
        return DB::transaction(function () use ($module): Module {
            $module->update(['is_active' => !$module->is_active]);

            return $module->fresh();
        });
    }

    public function delete(Module $module): bool
    {
        if ($module->tenants()->exists()) {
            throw DomainException::cannotDelete(
                'Module is assigned to one or more tenants.'
            );
        }

        if ($module->invoiceItems()->exists()) {
            throw DomainException::cannotDelete(
                'Module has been billed on existing invoices.'
            );
        }

        return (bool) DB::transaction(fn() => $module->delete());
    }

    public function restore(string $moduleId): Module
    {
        $module = Module::withTrashed()->findOrFail($moduleId);

        DB::transaction(fn() => $module->restore());

        return $module->fresh();
    }

    public function forceDelete(string $moduleId): bool
    {
        $module = Module::withTrashed()->findOrFail($moduleId);

        if ($module->tenants()->exists() || $module->invoiceItems()->exists()) {
            throw DomainException::cannotDelete(
                'Module has historical references and cannot be permanently deleted.'
            );
        }

        return (bool) DB::transaction(fn() => $module->forceDelete());
    }

    public function paginate(ModuleFilters $filters): LengthAwarePaginator
    {
        return Module::query()
            ->filtered($filters->toArray())
            ->paginate($filters->perPage)
            ->withQueryString();
    }
}