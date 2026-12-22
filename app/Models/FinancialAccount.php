<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class FinancialAccount extends Model
{
    use HasFactory, SoftDeletes;

    public const RESOURCE_COLUMNS = [
        'id',
        'chart_account_id',
        'name',
        'account_type',
        'provider',
        'account_number',
        'branch',
        'currency',
        'is_default',
        'is_active',
        'created_at',
    ];

    public const SORTS = [
        'name',
        'account_type',
        'is_default',
        'is_active',
        'created_at',
    ];

    public const TYPES = ['cash', 'bank', 'mobile_money'];

    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'name';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
        'chart_account_id',
        'name',
        'account_type',
        'provider',
        'account_number',
        'branch',
        'currency',
        'is_default',
        'is_active',
        'description',
    ];

    protected function casts(): array
    {
        return [
            'is_default' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    /* Relationships */

    public function chartAccount(): BelongsTo
    {
        return $this->belongsTo(ChartOfAccount::class, 'chart_account_id');
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class);
    }

    public function expensePayments(): HasMany
    {
        return $this->hasMany(ExpensePayment::class);
    }

    public function refunds(): HasMany
    {
        return $this->hasMany(Refund::class);
    }

    /* Scopes */

    public function scopeActive(Builder $q): Builder
    {
        return $q->where('is_active', true);
    }

    public function scopeDefault(Builder $q): Builder
    {
        return $q->where('is_default', true);
    }

    public function scopeOfType(Builder $q, string $type): Builder
    {
        return $q->where('account_type', $type);
    }

    public function scopeFiltered(Builder $q, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';
            $q->where(function (Builder $q) use ($term): void {
                $q->where('name', 'like', $term)
                    ->orWhere('account_number', 'like', $term)
                    ->orWhere('provider', 'like', $term);
            });
        }

        $type = (string) ($filters['account_type'] ?? '');
        if (in_array($type, self::TYPES, true)) {
            $q->where('account_type', $type);
        }

        if (array_key_exists('is_active', $filters) && $filters['is_active'] !== null && $filters['is_active'] !== '') {
            $q->where('is_active', filter_var($filters['is_active'], FILTER_VALIDATE_BOOLEAN));
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower((string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION));

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }
        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $q->orderBy('financial_accounts.' . $sort, $direction);
    }

    /* Helpers */

    public static function getDefault(): ?self
    {
        return static::active()->default()->first()
            ?? static::active()->ofType('cash')->first()
            ?? static::active()->first();
    }
}