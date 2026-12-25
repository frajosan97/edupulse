<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class ChartOfAccount extends Model
{
    use HasFactory, SoftDeletes;

    public const RESOURCE_COLUMNS = [
        'id',
        'parent_id',
        'account_code',
        'name',
        'account_type',
        'description',
        'is_system_account',
        'is_active',
        'created_at',
    ];

    public const SORTS = [
        'account_code',
        'name',
        'account_type',
        'is_active',
        'created_at',
    ];

    public const TYPES = ['asset', 'liability', 'equity', 'income', 'expense'];

    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'account_code';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
        'parent_id',
        'account_code',
        'name',
        'account_type',
        'description',
        'is_system_account',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_system_account' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    /* Relationships */

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    /**
     * Journal entry lines that post to this account.
     *
     * Explicit FK: `journal_entry_lines.chart_account_id` — Laravel's
     * convention guess (`chart_of_account_id`) doesn't exist on that table.
     */
    public function journalLines(): HasMany
    {
        return $this->hasMany(JournalEntryLine::class, 'chart_account_id');
    }

    public function financialAccounts(): HasMany
    {
        return $this->hasMany(FinancialAccount::class);
    }

    public function expenseCategories(): HasMany
    {
        return $this->hasMany(ExpenseCategory::class);
    }

    /* Scopes */

    public function scopeActive(Builder $q): Builder
    {
        return $q->where('is_active', true);
    }

    public function scopeOfType(Builder $q, string $type): Builder
    {
        return $q->where('account_type', $type);
    }

    public function scopeRoots(Builder $q): Builder
    {
        return $q->whereNull('parent_id');
    }

    /**
     * @param array<string, mixed> $filters
     */
    public function scopeFiltered(Builder $q, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';
            $q->where(function (Builder $q) use ($term): void {
                $q->where('name', 'like', $term)
                    ->orWhere('account_code', 'like', $term);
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

        return $q->orderBy('chart_of_accounts.' . $sort, $direction);
    }

    /* Helpers */

    public function currentBalance(): float
    {
        $row = $this->journalLines()
            ->selectRaw('COALESCE(SUM(debit), 0) as total_debit, COALESCE(SUM(credit), 0) as total_credit')
            ->first();

        return (float) ($row->total_debit ?? 0) - (float) ($row->total_credit ?? 0);
    }
}