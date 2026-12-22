<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class ClassModel extends Model
{
    use HasFactory;

    public const RESOURCE_COLUMNS = [
        'id',
        'curriculum_id',
        'grading_system_id',
        'name',
        'code',
        'level_order',
        'is_active',
        'created_at',
    ];

    public const SORTS = [
        'name',
        'code',
        'level_order',
        'is_active',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'level_order';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    protected $table = 'classes';

    protected $fillable = [
        'curriculum_id',
        'grading_system_id',
        'name',
        'code',
        'level_order',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'level_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Boot
    |--------------------------------------------------------------------------
    */

    protected static function booted(): void
    {
        static::creating(function (self $class): void {
            if (blank($class->code)) {
                $class->code = static::generateCode($class);
            }
        });

        static::updating(function (self $class): void {
            // Never allow an empty code to slip through on update either.
            if (blank($class->code)) {
                $class->code = static::generateCode($class);
            }
        });
    }

    /**
     * Generate a unique class code from the curriculum + class name.
     *
     * Format: {CURRICULUM_CODE}-{CLASS_SLUG}
     *   e.g.  CBC-GRADE-1   /  KCSE-FORM-4
     *
     * If the base code already exists, a numeric suffix is appended:
     *   CBC-GRADE-1-2, CBC-GRADE-1-3, …
     */
    public static function generateCode(self $class): string
    {
        $curriculumCode = $class->curriculum?->code
            ?? Curriculum::query()->whereKey($class->curriculum_id)->value('code');

        $prefix = $curriculumCode
            ? Str::upper(Str::slug((string) $curriculumCode, ''))
            : 'CLS';

        $nameSlug = Str::upper(Str::slug((string) $class->name, '-'));

        $base = trim("{$prefix}-{$nameSlug}", '-') ?: 'CLS';

        $candidate = $base;
        $suffix = 1;

        while (
            static::query()
                ->where('code', $candidate)
                ->when($class->exists, fn($q) => $q->whereKeyNot($class->getKey()))
                ->exists()
        ) {
            $suffix++;
            $candidate = "{$base}-{$suffix}";
        }

        return $candidate;
    }

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    /**
     * A class belongs to exactly one curriculum.
     *
     * @return BelongsTo<Curriculum, $this>
     */
    public function curriculum(): BelongsTo
    {
        return $this->belongsTo(Curriculum::class);
    }

    /**
     * @return BelongsTo<GradingSystem, $this>
     */
    public function gradingSystem(): BelongsTo
    {
        return $this->belongsTo(GradingSystem::class);
    }

    /**
     * @return BelongsToMany<Stream, $this, ClassStream>
     */
    public function streams(): BelongsToMany
    {
        return $this->belongsToMany(
            Stream::class,
            'class_streams',
            'class_id',
            'stream_id',
        )
            ->using(ClassStream::class)
            ->withPivot(['capacity', 'is_active'])
            ->withTimestamps();
    }

    /**
     * @return HasMany<ClassStream, $this>
     */
    public function classStreams(): HasMany
    {
        return $this->hasMany(ClassStream::class, 'class_id');
    }

    /**
     * @return HasMany<StudentClassEnrolment, $this>
     */
    public function enrolments(): HasMany
    {
        return $this->hasMany(StudentClassEnrolment::class, 'class_id');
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

    public function scopeForCurriculum(Builder $query, int $curriculumId): Builder
    {
        return $query->where('curriculum_id', $curriculumId);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query->orderBy('level_order');
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function scopeFiltered(Builder $query, array $filters): Builder
    {
        $search = trim((string) ($filters['search'] ?? ''));

        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';

            $query->where(function (Builder $query) use ($term): void {
                $query->where('name', 'like', $term)
                    ->orWhere('code', 'like', $term);
            });
        }

        if (!empty($filters['curriculum_id'])) {
            $query->where('curriculum_id', (int) $filters['curriculum_id']);
        }

        if (!empty($filters['grading_system_id'])) {
            $query->where('grading_system_id', (int) $filters['grading_system_id']);
        }

        if (
            array_key_exists('is_active', $filters)
            && $filters['is_active'] !== null
            && $filters['is_active'] !== ''
        ) {
            $query->where(
                'is_active',
                filter_var($filters['is_active'], FILTER_VALIDATE_BOOLEAN)
            );
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);
        $direction = strtolower((string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION));

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }

        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('classes.' . $sort, $direction);
    }

    /*
    |--------------------------------------------------------------------------
    | Accessors
    |--------------------------------------------------------------------------
    */

    public function getDisplayNameAttribute(): string
    {
        return $this->name;
    }

    public function getFullLabelAttribute(): string
    {
        return $this->curriculum
            ? "{$this->curriculum->code} - {$this->name}"
            : $this->name;
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    /**
     * Whether this class's curriculum matches the given code (e.g. 'CBC').
     */
    public function curriculumIs(string $code): bool
    {
        $current = $this->curriculum?->code;

        return $current !== null
            && strcasecmp($current, $code) === 0;
    }

    /**
     * Next class in the same curriculum (for promotion).
     */
    public function nextClass(): ?self
    {
        return static::where('curriculum_id', $this->curriculum_id)
            ->where('level_order', '>', $this->level_order)
            ->orderBy('level_order')
            ->first();
    }

    /**
     * Previous class in the same curriculum.
     */
    public function previousClass(): ?self
    {
        return static::where('curriculum_id', $this->curriculum_id)
            ->where('level_order', '<', $this->level_order)
            ->orderByDesc('level_order')
            ->first();
    }

    /**
     * Resolve the grading system: class-specific → curriculum → global default.
     */
    public function resolveGradingSystem(): ?GradingSystem
    {
        return $this->gradingSystem
            ?? $this->curriculum?->gradingSystem
            ?? GradingSystem::getDefault();
    }
}