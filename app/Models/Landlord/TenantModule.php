<?php

declare(strict_types=1);

namespace App\Models\Landlord;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\Pivot;
use Illuminate\Database\Eloquent\SoftDeletes;

class TenantModule extends Pivot
{
    use SoftDeletes;

    public const STATUSES = [
        'pending',
        'active',
        'inactive',
        'suspended',
        'expired',
    ];

    public const BILLING_CYCLES = [
        'monthly',
        'termly',
        'quarterly',
        'yearly',
    ];

    public const PIVOT_COLUMNS = [
        'id',
        'tenant_id',
        'module_id',
        'student_count',
        'status',
        'billing_cycle',
        'custom_amount',
        'custom_per_student_price',
        'activated_at',
        'expires_at',
        'billing_start_date',
        'billing_end_date',
    ];

    public $incrementing = true;

    protected $table = 'tenant_modules';

    protected $fillable = [
        'tenant_id',
        'module_id',
        'student_count',
        'status',
        'billing_cycle',
        'custom_amount',
        'custom_per_student_price',
        'activated_at',
        'expires_at',
        'billing_start_date',
        'billing_end_date',
    ];

    protected function casts(): array
    {
        return [
            'student_count' => 'integer',
            'custom_amount' => 'decimal:2',
            'custom_per_student_price' => 'decimal:2',
            'activated_at' => 'datetime',
            'expires_at' => 'datetime',
            'billing_start_date' => 'datetime',
            'billing_end_date' => 'datetime',
        ];
    }

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class, 'tenant_id', 'id');
    }

    public function module(): BelongsTo
    {
        return $this->belongsTo(Module::class, 'module_id');
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', 'active');
    }

    public function scopePending(Builder $query): Builder
    {
        return $query->where('status', 'pending');
    }

    public function scopeExpired(Builder $query): Builder
    {
        return $query->where('status', 'expired');
    }

    public function scopeForTenant(Builder $query, string $tenantId): Builder
    {
        return $query->where('tenant_id', $tenantId);
    }
}
