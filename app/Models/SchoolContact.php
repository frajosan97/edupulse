<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class SchoolContact extends Model
{
    use HasFactory, SoftDeletes;

    public const RESOURCE_COLUMNS = [
        'id',
        'contact_type',
        'label',
        'value',
        'is_primary',
        'is_public',
        'display_order',
        'is_active',
        'created_at',
    ];

    public const SORTS = [
        'contact_type',
        'label',
        'value',
        'display_order',
        'is_primary',
        'is_public',
        'is_active',
        'created_at',
    ];

    public const CONTACT_TYPES = [
        'email',
        'phone',
        'mobile',
        'website',
        'fax',
        'address',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'display_order';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
        'contact_type',
        'label',
        'value',
        'is_primary',
        'is_public',
        'display_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_primary' => 'boolean',
            'is_public' => 'boolean',
            'is_active' => 'boolean',
            'display_order' => 'integer',
        ];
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

    public function scopeInactive(Builder $query): Builder
    {
        return $query->where('is_active', false);
    }

    public function scopePublic(Builder $query): Builder
    {
        return $query->where('is_public', true);
    }

    public function scopePrivate(Builder $query): Builder
    {
        return $query->where('is_public', false);
    }

    public function scopePrimary(Builder $query): Builder
    {
        return $query->where('is_primary', true);
    }

    public function scopeOfType(Builder $query, string $type): Builder
    {
        return $query->where('contact_type', $type);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('display_order');
    }

    public function scopeFiltered(
        Builder $query,
        array $filters
    ): Builder {
        $search = trim((string) ($filters['search'] ?? ''));

        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';

            $query->where(function (Builder $query) use ($term): void {
                $query->where('label', 'like', $term)
                    ->orWhere('value', 'like', $term)
                    ->orWhere('contact_type', 'like', $term);
            });
        }

        $status = (string) ($filters['status'] ?? '');

        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        }

        $contactType = (string) ($filters['contact_type'] ?? '');

        if (in_array($contactType, self::CONTACT_TYPES, true)) {
            $query->where('contact_type', $contactType);
        }

        foreach (['is_active', 'is_public', 'is_primary'] as $field) {
            if (
                array_key_exists($field, $filters)
                && $filters[$field] !== null
            ) {
                $value = filter_var(
                    $filters[$field],
                    FILTER_VALIDATE_BOOLEAN
                );

                $query->where($field, $value);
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

        return $query->orderBy('school_contacts.' . $sort, $direction);
    }
}
