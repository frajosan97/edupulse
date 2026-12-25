<?php

declare(strict_types=1);

namespace App\Services\Tenant\Finance;

use App\Data\Tenant\Finance\FeeStructureFilters;
use App\Enums\Currency;
use App\Enums\InstitutionType;
use App\Models\AcademicPeriod;
use App\Models\AcademicYear;
use App\Models\ClassModel;
use App\Models\ClassStream;
use App\Models\Course;
use App\Models\FeeCategory;
use App\Models\FeeStructure;
use App\Models\FeeStructureItem;
use App\Models\Programme;
use App\Models\SchoolProfile;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use InvalidArgumentException;

class FeeStructureService
{
    private const DEFAULT_INSTITUTION_LEVEL = User::INSTITUTION_PRIMARY;

    private const VALID_INSTITUTION_LEVELS = [
        User::INSTITUTION_PRIMARY,
        User::INSTITUTION_SECONDARY,
        User::INSTITUTION_COLLEGE,
        User::INSTITUTION_UNIVERSITY,
    ];

    /* ────────────────────────────────────────────────────────────────────
     | Institution level
     | ──────────────────────────────────────────────────────────────────── */

    public function institutionLevel(): string
    {
        if (!tenancy()->initialized) {
            return self::DEFAULT_INSTITUTION_LEVEL;
        }

        $tenant = tenancy();

        $profileType = SchoolProfile::query()->value('institution_type');
        $tenantType = $tenant->tenant->institution_type ?? null;

        $level = $this->normalizeInstitutionType($profileType)
            ?? $this->normalizeInstitutionType($tenantType);

        if ($level === null || !in_array($level, self::VALID_INSTITUTION_LEVELS, true)) {
            throw new InvalidArgumentException(
                'A valid institution type must be configured in the school profile.'
            );
        }

        return $level;
    }

    public function isSchoolLevel(?string $level = null): bool
    {
        $level ??= $this->institutionLevel();

        return in_array($level, [
            User::INSTITUTION_PRIMARY,
            User::INSTITUTION_SECONDARY,
        ], true);
    }

    public function isTertiaryLevel(?string $level = null): bool
    {
        $level ??= $this->institutionLevel();

        return in_array($level, [
            User::INSTITUTION_COLLEGE,
            User::INSTITUTION_UNIVERSITY,
        ], true);
    }

    private function normalizeInstitutionType(mixed $value): ?string
    {
        if ($value instanceof InstitutionType) {
            return $value->value;
        }

        return is_string($value) && $value !== '' ? $value : null;
    }

    /* ────────────────────────────────────────────────────────────────────
     | Index
     | ──────────────────────────────────────────────────────────────────── */

    public function paginate(FeeStructureFilters $filters): LengthAwarePaginator
    {
        return $this->filteredQuery($filters)
            ->with([
                'academicYear:id,name,code',
                'academicPeriod:id,name',
                'programme:id,name',
                'class:id,name',
            ])
            ->withCount('items')
            ->withSum('items as total_amount', 'amount')
            ->orderBy($filters->sort, $filters->dir)
            ->orderBy('id')
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    /* ────────────────────────────────────────────────────────────────────
     | Create
     | ──────────────────────────────────────────────────────────────────── */

    public function create(array $data): FeeStructure
    {
        $level = $this->institutionLevel();

        $this->assertValidLevelInputs($level, $data);

        return DB::transaction(function () use ($data, $level): FeeStructure {
            $structure = FeeStructure::query()->create(
                $this->buildStructurePayload($data, $level),
            );

            $this->syncItems($structure, $data['items'] ?? [], $level);

            return $structure->fresh()->load('items.category');
        });
    }

    /* ────────────────────────────────────────────────────────────────────
     | Update
     | ──────────────────────────────────────────────────────────────────── */

    public function update(FeeStructure $structure, array $data): FeeStructure
    {
        $level = $this->institutionLevel();

        $this->assertValidUpdateInputs($level, $data);

        return DB::transaction(function () use ($structure, $data, $level): FeeStructure {
            $structure->update(
                $this->buildStructurePayload($data, $level),
            );

            if (array_key_exists('items', $data)) {
                $this->syncItems($structure, $data['items'], $level);
            }

            return $structure->fresh()->load('items.category');
        });
    }

    /* ────────────────────────────────────────────────────────────────────
     | Delete
     | ──────────────────────────────────────────────────────────────────── */

    public function delete(FeeStructure $structure): void
    {
        if ($structure->assignments()->exists()) {
            throw new \DomainException(
                'Fee structure has been assigned to students and cannot be deleted.'
            );
        }

        if ($structure->status === 'active') {
            throw new \DomainException(
                'Active fee structures cannot be deleted. Set status to inactive first.'
            );
        }

        $structure->delete();
    }

    /* ────────────────────────────────────────────────────────────────────
     | Show / Edit loaders
     | ──────────────────────────────────────────────────────────────────── */

    public function loadForShow(FeeStructure $structure): FeeStructure
    {
        return $structure->load([
            'academicYear:id,name,code',
            'academicPeriod:id,name',
            'programme:id,name',
            'class:id,name',
            'items.category:id,name',
        ]);
    }

    public function loadForEdit(FeeStructure $structure): FeeStructure
    {
        return $structure->load([
            'items.category:id,name',
            'academicYear:id,name,code',
            'academicPeriod:id,name',
            'programme:id,name',
            'class:id,name',
        ]);
    }

    public function totalAmount(FeeStructure $structure): float
    {
        return $structure->totalAmount();
    }

    public function canDelete(FeeStructure $structure): bool
    {
        return $structure->status !== 'active'
            && $structure->assignments()->count() === 0;
    }

    public function canEditItems(FeeStructure $structure): bool
    {
        return $structure->status !== 'active';
    }

    /* ────────────────────────────────────────────────────────────────────
     | Form options
     | ──────────────────────────────────────────────────────────────────── */

    /** @return array<string, mixed> */
    public function formOptions(): array
    {
        $level = $this->institutionLevel();

        $isSchool = $this->isSchoolLevel($level);
        $isTertiary = $this->isTertiaryLevel($level);

        return [
            'institution_level' => $level,
            'is_school_level' => $isSchool,
            'is_tertiary_level' => $isTertiary,

            'academic_years' => $this->academicYears(),
            'academic_periods' => $this->academicPeriods(),

            'classes' => $isSchool ? $this->classes() : [],
            'streams' => $isSchool ? $this->streams() : [],

            'programmes' => $isTertiary ? $this->programmes() : [],
            'courses' => $isTertiary ? $this->courses() : [],

            'fee_categories' => $this->feeCategories(),
            'currencies' => Currency::options(),
            'statuses' => $this->statusOptions(),
            'billing_bases' => $isTertiary
                ? $this->tertiaryBillingBases()
                : $this->schoolBillingBases(),
        ];
    }

    /* ────────────────────────────────────────────────────────────────────
     | Payload
     | ──────────────────────────────────────────────────────────────────── */

    private function buildStructurePayload(array $data, string $level): array
    {
        $payload = [
            'academic_year_id' => (int) $data['academic_year_id'],
            'academic_period_id' => $this->normalizeNullableInt($data['academic_period_id'] ?? null),
            'name' => $data['name'],
            'code' => $data['code'],
            'currency' => Currency::from($data['currency'])->value,
            'status' => $data['status'] ?? 'draft',
            'description' => $data['description'] ?? null,
        ];

        if ($this->isSchoolLevel($level)) {
            $payload['class_id'] = $this->normalizeNullableInt($data['class_id'] ?? null);
            if ($this->feeStructuresHasColumn('class_stream_id')) {
                $payload['class_stream_id'] = $this->normalizeNullableInt($data['class_stream_id'] ?? null);
            }
        }

        if ($this->isTertiaryLevel($level)) {
            $payload['programme_id'] = $this->normalizeNullableInt($data['programme_id'] ?? null);
            if ($this->feeStructuresHasColumn('course_id')) {
                $payload['course_id'] = $this->normalizeNullableInt($data['course_id'] ?? null);
            }
        }

        return $payload;
    }

    /* ────────────────────────────────────────────────────────────────────
     | Validation guards (defence in depth — requests already validate)
     | ──────────────────────────────────────────────────────────────────── */

    private function assertValidLevelInputs(string $level, array $data): void
    {
        if ($this->isSchoolLevel($level)) {
            if (empty($data['class_id'])) {
                throw new InvalidArgumentException(
                    'A class is required for '
                    . User::institutionLevelLabel($level)
                    . ' fee structures.'
                );
            }

            if (!empty($data['programme_id']) || !empty($data['course_id'])) {
                throw new InvalidArgumentException(
                    'Programme / course are not valid for '
                    . User::institutionLevelLabel($level)
                    . ' fee structures.'
                );
            }

            return;
        }

        if ($this->isTertiaryLevel($level)) {
            if (empty($data['programme_id'])) {
                throw new InvalidArgumentException(
                    'A programme is required for '
                    . User::institutionLevelLabel($level)
                    . ' fee structures.'
                );
            }

            if (!empty($data['class_id']) || !empty($data['class_stream_id'])) {
                throw new InvalidArgumentException(
                    'Class / stream are not valid for '
                    . User::institutionLevelLabel($level)
                    . ' fee structures.'
                );
            }

            return;
        }

        throw new InvalidArgumentException("Unknown institution level `{$level}`.");
    }

    private function assertValidUpdateInputs(string $level, array $data): void
    {
        if ($this->isSchoolLevel($level)) {
            if (!empty($data['programme_id']) || !empty($data['course_id'])) {
                throw new InvalidArgumentException(
                    'Programme / course are not valid for '
                    . User::institutionLevelLabel($level)
                    . ' fee structures.'
                );
            }

            return;
        }

        if ($this->isTertiaryLevel($level)) {
            if (!empty($data['class_id']) || !empty($data['class_stream_id'])) {
                throw new InvalidArgumentException(
                    'Class / stream are not valid for '
                    . User::institutionLevelLabel($level)
                    . ' fee structures.'
                );
            }

            return;
        }

        throw new InvalidArgumentException("Unknown institution level `{$level}`.");
    }

    /* ────────────────────────────────────────────────────────────────────
     | Items
     | ──────────────────────────────────────────────────────────────────── */

    private function syncItems(FeeStructure $structure, array $items, string $level): void
    {
        $allowedBases = $this->isTertiaryLevel($level)
            ? ['fixed', 'per_student', 'per_unit', 'per_credit_hour']
            : ['fixed', 'per_student'];

        $structure->items()->delete();

        $order = 0;
        foreach ($items as $item) {
            $basis = (string) ($item['billing_basis'] ?? 'fixed');
            if (!in_array($basis, $allowedBases, true)) {
                $basis = 'fixed';
            }

            FeeStructureItem::query()->create([
                'fee_structure_id' => $structure->id,
                'fee_category_id' => $this->normalizeNullableInt($item['fee_category_id'] ?? null),
                'description' => $item['description'],
                'billing_basis' => $basis,
                'amount' => (float) ($item['amount'] ?? 0),
                'is_mandatory' => (bool) ($item['is_mandatory'] ?? true),
                'display_order' => $item['display_order'] ?? ++$order,
            ]);
        }
    }

    /* ────────────────────────────────────────────────────────────────────
     | Filter query
     | ──────────────────────────────────────────────────────────────────── */

    private function filteredQuery(FeeStructureFilters $filters): Builder
    {
        return FeeStructure::query()
            ->when($filters->search !== null, function (Builder $q) use ($filters): void {
                $term = '%' . addcslashes($filters->search, '\\%_') . '%';
                $q->where(function (Builder $w) use ($term): void {
                    $w->where('name', 'like', $term)
                        ->orWhere('code', 'like', $term);
                });
            })
            ->when($filters->status !== null, fn(Builder $q) => $q->where('status', $filters->status))
            ->when($filters->academicYearId !== null, fn(Builder $q) => $q->where('academic_year_id', $filters->academicYearId));
    }

    /* ────────────────────────────────────────────────────────────────────
     | Schema caches
     | ──────────────────────────────────────────────────────────────────── */

    private function feeStructuresHasColumn(string $column): bool
    {
        static $cols = null;
        $cols ??= Schema::getColumnListing('fee_structures');
        return in_array($column, $cols, true);
    }

    /* ────────────────────────────────────────────────────────────────────
     | Option builders
     | ──────────────────────────────────────────────────────────────────── */

    private function academicYears(): array
    {
        return AcademicYear::query()
            ->orderByDesc('id')
            ->get(['id', 'code'])
            ->map(fn($y): array => ['value' => $y->id, 'label' => $y->code])
            ->all();
    }

    private function academicPeriods(): array
    {
        return AcademicPeriod::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($p): array => ['value' => $p->id, 'label' => $p->name])
            ->all();
    }

    private function classes(): array
    {
        return ClassModel::query()
            ->with('curriculum:id,code')
            ->orderBy('level_order')
            ->get()
            ->map(fn($c): array => [
                'value' => $c->id,
                'label' => $c->name,
                'curriculum_code' => $c->curriculum?->code,
            ])
            ->all();
    }

    private function streams(): array
    {
        return ClassStream::query()
            ->active()
            ->with(['class:id,name', 'stream:id,name'])
            ->orderBy('class_id')
            ->get()
            ->map(fn($s): array => [
                'value' => $s->id,
                'label' => "{$s->class->name} - {$s->stream->name}",
                'class_id' => $s->class_id,
            ])
            ->all();
    }

    private function programmes(): array
    {
        return Programme::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($p): array => ['value' => $p->id, 'label' => $p->name])
            ->all();
    }

    private function courses(): array
    {
        return Course::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($c): array => ['value' => $c->id, 'label' => $c->name])
            ->all();
    }

    private function feeCategories(): array
    {
        return FeeCategory::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($c): array => ['value' => $c->id, 'label' => $c->name])
            ->all();
    }

    private function statusOptions(): array
    {
        return collect(['draft', 'active', 'inactive'])
            ->map(fn($s): array => ['value' => $s, 'label' => ucfirst($s)])
            ->all();
    }

    private function schoolBillingBases(): array
    {
        return collect(['fixed', 'per_student'])
            ->map(fn($b): array => ['value' => $b, 'label' => Str::headline($b)])
            ->all();
    }

    private function tertiaryBillingBases(): array
    {
        return collect(['fixed', 'per_student', 'per_unit', 'per_credit_hour'])
            ->map(fn($b): array => ['value' => $b, 'label' => Str::headline($b)])
            ->all();
    }

    private function normalizeNullableInt(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }
        return (int) $value;
    }
}