<?php

declare(strict_types=1);

namespace App\Services\Landlord;

use App\Models\Landlord\Module;
use Illuminate\Support\Facades\DB;

class TenantCatalogueService
{
    public function forForm(): array
    {
        return [
            'modules' => $this->modules(),
            'counties' => $this->counties(),
            'constituencies' => $this->constituencies(),
            'wards' => $this->wards(),
            'institutionTypes' => $this->institutionTypes(),
            'tenantStatuses' => $this->tenantStatuses(),
            'moduleStatuses' => $this->moduleStatuses(),
        ];
    }

    private function modules(): array
    {
        return Module::query()
            ->where('is_active', true)
            ->orderBy('order_number')
            ->get([
                'id',
                'name',
                'slug',
                'code',
                'order_number',
                'icon',
                'description',
                'base_price',
                'included_students',
                'per_student_price',
                'max_bill_amount',
                'featured',
                'features',
            ])
            ->toArray();
    }

    private function counties(): array
    {
        return DB::table('counties')
            ->orderBy('name')
            ->get(['id', 'name'])
            ->toArray();
    }

    private function constituencies(): array
    {
        return DB::table('constituencies')
            ->orderBy('name')
            ->get(['id', 'name', 'county_id'])
            ->toArray();
    }

    private function wards(): array
    {
        return DB::table('wards')
            ->orderBy('name')
            ->get(['id', 'name', 'constituency_id'])
            ->toArray();
    }

    private function institutionTypes(): array
    {
        return [
            ['value' => 'primary', 'label' => 'Primary School'],
            ['value' => 'secondary', 'label' => 'Secondary School'],
            ['value' => 'college', 'label' => 'College'],
            ['value' => 'university', 'label' => 'University'],
        ];
    }

    private function tenantStatuses(): array
    {
        return [
            ['value' => 'pending', 'label' => 'Pending'],
            ['value' => 'active', 'label' => 'Active'],
            ['value' => 'suspended', 'label' => 'Suspended'],
            ['value' => 'cancelled', 'label' => 'Cancelled'],
        ];
    }

    private function moduleStatuses(): array
    {
        return [
            ['value' => 'pending', 'label' => 'Pending'],
            ['value' => 'active', 'label' => 'Active'],
            ['value' => 'suspended', 'label' => 'Suspended'],
            ['value' => 'expired', 'label' => 'Expired'],
            ['value' => 'cancelled', 'label' => 'Cancelled'],
        ];
    }
}