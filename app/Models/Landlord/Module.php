<?php

declare(strict_types=1);

namespace App\Models\Landlord;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Module extends Model
{
    use SoftDeletes;

    public const RESOURCE_COLUMNS = [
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
        'is_active',
        'features',
    ];

    public const SORTS = [
        'name',
        'code',
        'order_number',
        'base_price',
        'featured',
        'is_active',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'order_number';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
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
        'is_active',
        'features',
    ];

    protected function casts(): array
    {
        return [
            'features' => 'array',
            'featured' => 'boolean',
            'is_active' => 'boolean',
            'base_price' => 'decimal:2',
            'per_student_price' => 'decimal:2',
            'max_bill_amount' => 'decimal:2',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    public function tenants(): BelongsToMany
    {
        return $this->belongsToMany(
            Tenant::class,
            'tenant_modules',
            'module_id',
            'tenant_id'
        )
            ->using(TenantModule::class)
            ->withPivot(TenantModule::PIVOT_COLUMNS)
            ->withTimestamps();
    }

    /**
     * @return HasMany<TenantModule, $this>
     */
    public function assignments(): HasMany
    {
        return $this->hasMany(TenantModule::class, 'module_id');
    }

    public function invoiceItems(): HasMany
    {
        return $this->hasMany(InvoiceItem::class, 'module_id');
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes
    |--------------------------------------------------------------------------
    */

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeFeatured(Builder $query): Builder
    {
        return $query->where('featured', true);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('order_number');
    }

    public function scopeFiltered(
        Builder $query,
        array $filters
    ): Builder {
        $search = trim((string) ($filters['search'] ?? ''));

        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';

            $query->where(function (Builder $query) use ($term): void {
                $query->where('name', 'like', $term)
                    ->orWhere('code', 'like', $term)
                    ->orWhere('slug', 'like', $term);
            });
        }

        $status = (string) ($filters['status'] ?? '');

        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        }

        if (array_key_exists('featured', $filters)) {
            $featured = filter_var($filters['featured'], FILTER_VALIDATE_BOOLEAN);
            if ($filters['featured'] !== null) {
                $query->where('featured', $featured);
            }
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower(
            (string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION)
        );

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }

        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('modules.' . $sort, $direction);
    }
}
