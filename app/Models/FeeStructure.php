<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class FeeStructure extends Model
{
    use HasFactory, SoftDeletes;

    public const RESOURCE_COLUMNS = [
        'id',
        'academic_year_id',
        'academic_period_id',
        'programme_id',
        'class_id',
        'name',
        'code',
        'currency',
        'status',
        'description',
        'created_at',
    ];

    public const SORTS = ['name', 'code', 'status', 'created_at'];

    public const STATUSES = ['draft', 'active', 'inactive'];

    public const SORT_DIRECTIONS = ['asc', 'desc'];
    public const DEFAULT_SORT = 'name';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $fillable = [
        'academic_year_id',
        'academic_period_id',
        'programme_id',
        'class_id',
        'name',
        'code',
        'currency',
        'status',
        'description',
    ];

    protected function casts(): array
    {
        return [];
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

    public function programme(): BelongsTo
    {
        return $this->belongsTo(Programme::class);
    }

    public function class(): BelongsTo
    {
        return $this->belongsTo(ClassModel::class, 'class_id');
    }

    public function items(): HasMany
    {
        return $this->hasMany(FeeStructureItem::class)->orderBy('display_order');
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(StudentFeeAssignment::class);
    }

    /* Scopes */

    public function scopeActive(Builder $q): Builder
    {
        return $q->where('status', 'active');
    }

    public function scopeForYear(Builder $q, int $yearId): Builder
    {
        return $q->where('academic_year_id', $yearId);
    }

    public function scopeForPeriod(Builder $q, int $periodId): Builder
    {
        return $q->where('academic_period_id', $periodId);
    }

    public function scopeFiltered(Builder $q, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));
        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';
            $q->where(function (Builder $q) use ($term): void {
                $q->where('name', 'like', $term)->orWhere('code', 'like', $term);
            });
        }

        if (!empty($filters['academic_year_id'])) {
            $q->where('academic_year_id', (int) $filters['academic_year_id']);
        }

        if (!empty($filters['academic_period_id'])) {
            $q->where('academic_period_id', (int) $filters['academic_period_id']);
        }

        if (!empty($filters['class_id'])) {
            $q->where('class_id', (int) $filters['class_id']);
        }

        if (!empty($filters['programme_id'])) {
            $q->where('programme_id', (int) $filters['programme_id']);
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

        return $q->orderBy('fee_structures.' . $sort, $direction);
    }

    /* Helpers */

    public function totalAmount(): float
    {
        return (float) $this->items()->sum('amount');
    }
}