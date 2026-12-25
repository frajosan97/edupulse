<?php

declare(strict_types=1);

namespace App\Services\Tenant;

use App\Data\Tenant\DepartmentFilters;
use App\Enums\DivisionLevel;
use App\Enums\InstitutionType;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\School;
use App\Models\SchoolProfile;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use InvalidArgumentException;

class DepartmentService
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

    private function normalizeInstitutionType(mixed $value): ?string
    {
        if ($value instanceof InstitutionType) {
            return $value->value;
        }

        return is_string($value) && $value !== '' ? $value : null;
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

    /* ────────────────────────────────────────────────────────────────────
     | Hierarchy visibility
     | ──────────────────────────────────────────────────────────────────── */

    /**
     * Faculties are a tertiary concept (college / university).
     */
    public function usesFaculties(?string $level = null): bool
    {
        $level ??= $this->institutionLevel();

        if (!$this->isTertiaryLevel($level)) {
            return false;
        }

        $highest = SchoolProfile::highestLevel();

        return in_array(
            DivisionLevel::Faculty,
            DivisionLevel::atOrBelow($highest),
            true,
        );
    }

    /**
     * Schools are a tertiary concept (college / university).
     */
    public function usesSchools(?string $level = null): bool
    {
        $level ??= $this->institutionLevel();

        if (!$this->isTertiaryLevel($level)) {
            return false;
        }

        $highest = SchoolProfile::highestLevel();

        return in_array(
            DivisionLevel::School,
            DivisionLevel::atOrBelow($highest),
            true,
        );
    }

    /**
     * Subjects are a school-level concept (primary / secondary).
     * Tertiary institutions use courses/units instead.
     */
    public function usesSubjects(?string $level = null): bool
    {
        return $this->isSchoolLevel($level);
    }

    /* ────────────────────────────────────────────────────────────────────
     | Index
     | ──────────────────────────────────────────────────────────────────── */

    public function paginate(DepartmentFilters $filters): LengthAwarePaginator
    {
        $relations = ['headOfDepartment:id,name,email'];
        $counts = [];

        if ($this->usesFaculties()) {
            $relations[] = 'faculty:id,name,code';
        }

        if ($this->usesSchools()) {
            $relations[] = 'school:id,faculty_id,name,code';
        }

        if ($this->isTertiaryLevel()) {
            $counts[] = 'programmes';
        }

        if ($this->usesSubjects()) {
            $counts[] = 'subjects';
        }

        return Department::query()
            ->with($relations)
            ->when($counts !== [], fn($q) => $q->withCount($counts))
            ->filtered($filters->toArray())
            ->when($filters->trashed === 'only', fn($q) => $q->onlyTrashed())
            ->when($filters->trashed === 'with', fn($q) => $q->withTrashed())
            ->orderBy(
                'departments.' . ($filters->sort ?? Department::DEFAULT_SORT),
                $filters->dir ?? Department::DEFAULT_SORT_DIRECTION,
            )
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    /* ────────────────────────────────────────────────────────────────────
     | Form options
     | ──────────────────────────────────────────────────────────────────── */

    /**
     * @return array<string, mixed>
     */
    public function formOptions(): array
    {
        $level = $this->institutionLevel();

        return [
            'institution_level' => $level,
            'is_school_level' => $this->isSchoolLevel($level),
            'is_tertiary_level' => $this->isTertiaryLevel($level),
            'uses_faculties' => $this->usesFaculties($level),
            'uses_schools' => $this->usesSchools($level),
            'uses_subjects' => $this->usesSubjects($level),

            'faculties' => $this->usesFaculties($level)
                ? Faculty::query()
                    ->active()
                    ->ordered()
                    ->get(['id', 'name', 'code'])
                    ->map(fn($f): array => [
                        'value' => $f->id,
                        'label' => $f->code ? "{$f->name} ({$f->code})" : $f->name,
                    ])
                    ->all()
                : [],

            'schools' => $this->usesSchools($level)
                ? School::query()
                    ->active()
                    ->ordered()
                    ->get(['id', 'faculty_id', 'name', 'code'])
                    ->map(fn($s): array => [
                        'value' => $s->id,
                        'label' => $s->code ? "{$s->name} ({$s->code})" : $s->name,
                        'faculty_id' => $s->faculty_id,
                    ])
                    ->all()
                : [],

            'heads_of_department' => $this->headOfDepartmentOptions(),
        ];
    }

    /**
     * Candidate users for the head-of-department picker.
     * Restricted to active users holding a staff role.
     *
     * @return array<int, array{value: int, label: string, email: ?string}>
     */
    private function headOfDepartmentOptions(): array
    {
        return User::query()
            ->where('status', User::STATUS_ACTIVE)
            ->whereHas('roles', fn($q) => $q->whereIn('name', User::STAFF_ROLES))
            ->orderBy('first_name')
            ->orderBy('last_name')
            ->get(['id', 'first_name', 'middle_name', 'last_name', 'email'])
            ->map(fn($u): array => [
                'value' => $u->id,
                'label' => trim(implode(' ', array_filter([
                    $u->first_name,
                    $u->middle_name,
                    $u->last_name,
                ]))) ?: $u->email,
                'email' => $u->email,
            ])
            ->all();
    }

    /* ────────────────────────────────────────────────────────────────────
     | Validation guards
     | ──────────────────────────────────────────────────────────────────── */

    /**
     * @param  array<string, mixed>  $data
     *
     * @throws InvalidArgumentException
     */
    public function assertValidInputs(array $data): void
    {
        $level = $this->institutionLevel();

        // School-level (primary/secondary): no faculties or schools
        if ($this->isSchoolLevel($level)) {
            if (!empty($data['faculty_id'])) {
                throw new InvalidArgumentException(
                    'Faculty is not valid for '
                    . User::institutionLevelLabel($level)
                    . ' institutions.'
                );
            }

            if (!empty($data['school_id'])) {
                throw new InvalidArgumentException(
                    'School is not valid for '
                    . User::institutionLevelLabel($level)
                    . ' institutions.'
                );
            }
        }

        // Tertiary (college/university): faculties/schools may apply,
        // but only if the highest configured division supports them.
        if ($this->isTertiaryLevel($level)) {
            if (!empty($data['faculty_id']) && !$this->usesFaculties($level)) {
                throw new InvalidArgumentException(
                    'Faculty is not valid for '
                    . User::institutionLevelLabel($level)
                    . ' institutions.'
                );
            }

            if (!empty($data['school_id']) && !$this->usesSchools($level)) {
                throw new InvalidArgumentException(
                    'School is not valid for '
                    . User::institutionLevelLabel($level)
                    . ' institutions.'
                );
            }
        }
    }

    /**
     * Remove level-invalid keys before persisting.
     * School-level tenants never write faculty_id / school_id.
     *
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function filterPersistableData(array $data): array
    {
        if (!$this->usesFaculties()) {
            unset($data['faculty_id']);
        }

        if (!$this->usesSchools()) {
            unset($data['school_id']);
        }

        return $data;
    }

    /* ────────────────────────────────────────────────────────────────────
     | Delete guard
     | ──────────────────────────────────────────────────────────────────── */

    public function canBeDeleted(Department $department): bool
    {
        // Tertiary departments own programmes.
        if ($this->isTertiaryLevel() && $department->programmes()->count() > 0) {
            return false;
        }

        // School-level departments own subjects.
        if ($this->usesSubjects() && $department->subjects()->count() > 0) {
            return false;
        }

        return true;
    }
}