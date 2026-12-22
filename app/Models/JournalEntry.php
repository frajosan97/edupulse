<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class JournalEntry extends Model
{
    use HasFactory;

    public const RESOURCE_COLUMNS = [
        'id',
        'academic_year_id',
        'academic_period_id',
        'entry_number',
        'entry_date',
        'description',
        'source_type',
        'source_id',
        'status',
        'posted_by',
        'posted_at',
        'created_at',
    ];

    public const SORTS = [
        'entry_number',
        'entry_date',
        'status',
        'posted_at',
        'created_at',
    ];

    public const STATUSES = ['draft', 'posted', 'reversed'];

    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'entry_date';
    public const DEFAULT_SORT_DIRECTION = 'desc';
    public const DEFAULT_PAGE_SIZE = 25;
    public const PAGE_SIZES = [10, 25, 50, 100];
    public const CODE_PREFIX = 'JE-';

    protected $fillable = [
        'academic_year_id',
        'academic_period_id',
        'entry_number',
        'entry_date',
        'description',
        'source_type',
        'source_id',
        'status',
        'posted_by',
        'posted_at',
        'reversed_by',
        'remarks',
    ];

    protected function casts(): array
    {
        return [
            'entry_date' => 'date',
            'posted_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $entry): void {
            if (blank($entry->entry_number)) {
                $entry->entry_number = static::generateEntryNumber();
            }
        });
    }

    public static function generateEntryNumber(): string
    {
        $prefix = self::CODE_PREFIX . now()->format('Ymd') . '-';
        $last = static::query()
            ->where('entry_number', 'like', $prefix . '%')
            ->orderByDesc('entry_number')
            ->value('entry_number');

        $sequence = 1;
        if ($last && preg_match('/(\d+)$/', (string) $last, $m)) {
            $sequence = ((int) $m[1]) + 1;
        }

        return $prefix . str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
    }

    /* Relationships */

    public function academicYear(): BelongsTo
    {
        return $this->belongsTo(AcademicYear::class);
    }

    public function academicPeriod(): BelongsTo
    {
        return $this->belongsTo(AcademicPeriod::class);
    }

    public function lines(): HasMany
    {
        return $this->hasMany(JournalEntryLine::class)->orderBy('line_order');
    }

    public function poster(): BelongsTo
    {
        return $this->belongsTo(User::class, 'posted_by');
    }

    public function reversedBy(): BelongsTo
    {
        return $this->belongsTo(self::class, 'reversed_by');
    }

    /* Scopes */

    public function scopeDraft(Builder $q): Builder
    {
        return $q->where('status', 'draft');
    }

    public function scopePosted(Builder $q): Builder
    {
        return $q->where('status', 'posted');
    }

    public function scopeForSource(Builder $q, string $type, int $id): Builder
    {
        return $q->where('source_type', $type)->where('source_id', $id);
    }

    public function scopeFiltered(Builder $q, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';
            $q->where(function (Builder $q) use ($term): void {
                $q->where('entry_number', 'like', $term)
                    ->orWhere('description', 'like', $term);
            });
        }

        $status = (string) ($filters['status'] ?? '');
        if (in_array($status, self::STATUSES, true)) {
            $q->where('status', $status);
        }

        if (!empty($filters['academic_year_id'])) {
            $q->where('academic_year_id', (int) $filters['academic_year_id']);
        }

        if (!empty($filters['academic_period_id'])) {
            $q->where('academic_period_id', (int) $filters['academic_period_id']);
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower((string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION));

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }
        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $q->orderBy('journal_entries.' . $sort, $direction);
    }

    /* Helpers */

    public function totalDebit(): float
    {
        return (float) $this->lines()->sum('debit');
    }

    public function totalCredit(): float
    {
        return (float) $this->lines()->sum('credit');
    }

    public function isBalanced(): bool
    {
        return abs($this->totalDebit() - $this->totalCredit()) < 0.01;
    }

    public function post(?int $userId = null): bool
    {
        if ($this->status === 'posted') {
            return true;
        }

        if (!$this->isBalanced()) {
            throw new \RuntimeException("Journal entry {$this->entry_number} is not balanced.");
        }

        return $this->update([
            'status' => 'posted',
            'posted_by' => $userId ?? auth()->id(),
            'posted_at' => now(),
        ]);
    }
}