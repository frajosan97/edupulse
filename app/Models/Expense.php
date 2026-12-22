<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Expense extends Model
{
    use HasFactory;

    public const RESOURCE_COLUMNS = [
        'id',
        'expense_category_id',
        'vendor_id',
        'expense_number',
        'description',
        'expense_date',
        'subtotal',
        'tax',
        'total',
        'amount_paid',
        'balance',
        'status',
        'created_at',
    ];

    public const SORTS = [
        'expense_number',
        'expense_date',
        'total',
        'balance',
        'status',
        'created_at',
    ];

    public const STATUSES = ['draft', 'pending', 'approved', 'partially_paid', 'paid', 'cancelled'];

    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'expense_date';
    public const DEFAULT_SORT_DIRECTION = 'desc';
    public const DEFAULT_PAGE_SIZE = 25;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
        'expense_category_id',
        'vendor_id',
        'financial_account_id',
        'academic_year_id',
        'academic_period_id',
        'journal_entry_id',
        'expense_number',
        'description',
        'reference_number',
        'expense_date',
        'subtotal',
        'tax',
        'total',
        'amount_paid',
        'balance',
        'currency',
        'status',
        'created_by',
        'approved_by',
        'approved_at',
        'paid_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'expense_date' => 'date',
            'subtotal' => 'decimal:2',
            'tax' => 'decimal:2',
            'total' => 'decimal:2',
            'amount_paid' => 'decimal:2',
            'balance' => 'decimal:2',
            'approved_at' => 'datetime',
            'paid_at' => 'datetime',
        ];
    }

    /* Relationships */

    public function category(): BelongsTo
    {
        return $this->belongsTo(ExpenseCategory::class, 'expense_category_id');
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(FinanceVendor::class, 'vendor_id');
    }

    public function financialAccount(): BelongsTo
    {
        return $this->belongsTo(FinancialAccount::class);
    }

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function academicPeriod(): BelongsTo
    {
        return $this->belongsTo(AcademicPeriod::class);
    }

    public function journalEntry(): BelongsTo
    {
        return $this->belongsTo(JournalEntry::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(ExpensePayment::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /* Scopes */

    public function scopeUnpaid(Builder $q): Builder
    {
        return $q->whereIn('status', ['approved', 'partially_paid'])->where('balance', '>', 0);
    }

    public function scopeOverdue(Builder $q): Builder
    {
        return $q->where('balance', '>', 0)
            ->where('expense_date', '<', now()->subDays(30)->toDateString());
    }

    public function scopeFiltered(Builder $q, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';
            $q->where(function (Builder $q) use ($term): void {
                $q->where('expense_number', 'like', $term)
                    ->orWhere('description', 'like', $term)
                    ->orWhere('reference_number', 'like', $term);
            });
        }

        if (!empty($filters['expense_category_id'])) {
            $q->where('expense_category_id', (int) $filters['expense_category_id']);
        }

        if (!empty($filters['vendor_id'])) {
            $q->where('vendor_id', (int) $filters['vendor_id']);
        }

        $status = (string) ($filters['status'] ?? '');
        if (in_array($status, self::STATUSES, true)) {
            $q->where('status', $status);
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower((string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION));

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }
        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $q->orderBy('expenses.' . $sort, $direction);
    }

    /* Helpers */

    public function recalculate(): void
    {
        $paid = (float) $this->payments()->where('status', 'completed')->sum('amount');
        $balance = max(0, (float) $this->total - $paid);

        $status = $this->status;
        if (!in_array($status, ['draft', 'pending', 'cancelled'], true)) {
            $status = $balance <= 0
                ? 'paid'
                : ($paid > 0 ? 'partially_paid' : 'approved');
        }

        $this->forceFill([
            'amount_paid' => $paid,
            'balance' => $balance,
            'status' => $status,
            'paid_at' => $balance <= 0 ? ($this->paid_at ?? now()) : null,
        ])->save();
    }
}