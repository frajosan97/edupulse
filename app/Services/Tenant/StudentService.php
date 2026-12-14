<?php

declare(strict_types=1);

namespace App\Services\Tenant;

use App\Data\Tenant\StudentData;
use App\Data\Tenant\StudentFilters;
use App\Enums\InstitutionType;
use App\Models\AcademicYear;
use App\Models\ClassModel;
use App\Models\ClassStream;
use App\Models\Constituency;
use App\Models\County;
use App\Models\Course;
use App\Models\Location;
use App\Models\Programme;
use App\Models\SchoolProfile;
use App\Models\Student;
use App\Models\StudentClassEnrolment;
use App\Models\StudentProgrammeEnrolment;
use App\Models\StudentSubject;
use App\Models\StudentUnit;
use App\Models\Subject;
use App\Models\Unit;
use App\Models\User;
use App\Models\Ward;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

class StudentService
{
    private const DEFAULT_INSTITUTION_LEVEL = User::INSTITUTION_PRIMARY;

    private const VALID_INSTITUTION_LEVELS = [
        User::INSTITUTION_PRIMARY,
        User::INSTITUTION_SECONDARY,
        User::INSTITUTION_COLLEGE,
        User::INSTITUTION_UNIVERSITY,
    ];

    /*
    |--------------------------------------------------------------------------
    | Institution level
    |--------------------------------------------------------------------------
    */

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

    private function isSchoolLevel(?string $level = null): bool
    {
        $level ??= $this->institutionLevel();

        return in_array($level, [
            User::INSTITUTION_PRIMARY,
            User::INSTITUTION_SECONDARY,
        ], true);
    }

    private function isTertiaryLevel(?string $level = null): bool
    {
        $level ??= $this->institutionLevel();

        return in_array($level, [
            User::INSTITUTION_COLLEGE,
            User::INSTITUTION_UNIVERSITY,
        ], true);
    }

    /*
    |--------------------------------------------------------------------------
    | Student relationships
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<int, string>
     */
    private function studentRelationships(): array
    {
        $relations = [
            'user',
            // ── GEO: eager-load geography labels alongside the user
            'user.county:id,name',
            'user.constituency:id,name',
            'user.ward:id,name',
            'user.location:id,name',
        ];

        if ($this->isSchoolLevel()) {
            return array_merge($relations, [
                'classEnrolments.class',
                'classEnrolments.classStream',
                'classEnrolments.academicYear',
            ]);
        }

        if ($this->isTertiaryLevel()) {
            return array_merge($relations, [
                'programmeEnrolments.programme',
                'programmeEnrolments.course',
                'programmeEnrolments.academicYear',
            ]);
        }

        return $relations;
    }

    public function loadStudentRelationships(Student $student): Student
    {
        return $student->load($this->studentRelationships());
    }

    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function paginate(StudentFilters $filters): LengthAwarePaginator
    {
        $hasGeographyFilter = $filters->countyId !== null
            || $filters->constituencyId !== null
            || $filters->wardId !== null
            || $filters->locationId !== null;

        return Student::query()
            ->without([
                'classEnrolments',
                'programmeEnrolments',
            ])
            ->with($this->studentRelationships())
            ->when(
                $filters->search !== '',
                fn($q) => $q->search($filters->search)
            )
            ->when(
                $filters->status !== '',
                fn($q) => $q->where('student_status', $filters->status)
            )
            // ── GEO: geography filters now live on `users`
            ->when(
                $hasGeographyFilter,
                fn($q) => $q->whereHas(
                    'user',
                    fn($u) => $u
                        ->when(
                            $filters->countyId !== null,
                            fn($x) => $x->where('county_id', $filters->countyId)
                        )
                        ->when(
                            $filters->constituencyId !== null,
                            fn($x) => $x->where('constituency_id', $filters->constituencyId)
                        )
                        ->when(
                            $filters->wardId !== null,
                            fn($x) => $x->where('ward_id', $filters->wardId)
                        )
                        ->when(
                            $filters->locationId !== null,
                            fn($x) => $x->where('location_id', $filters->locationId)
                        )
                )
            )
            ->when(
                $filters->trashed === 'only',
                fn($q) => $q->onlyTrashed()
            )
            ->when(
                $filters->trashed === 'with',
                fn($q) => $q->withTrashed()
            )
            ->orderBy($filters->sort, $filters->dir)
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    /*
    |--------------------------------------------------------------------------
    | Create
    |--------------------------------------------------------------------------
    */

    /**
     * @return array{student: Student, plain_password: string}
     */
    public function create(StudentData $data): array
    {
        $level = $this->institutionLevel();

        $this->assertValidLevelInputs($level, $data);

        $plainPassword = Str::password(12);

        return DB::transaction(function () use ($data, $level, $plainPassword): array {
            // 1. User identity (incl. optional geography)
            /** @var User $user */
            $user = User::query()->create([
                'first_name' => $data->first_name,
                'middle_name' => $data->middle_name,
                'last_name' => $data->last_name,
                'email' => $data->email,
                'phone' => $data->phone,
                'gender' => $data->gender,
                'status' => User::STATUS_PENDING,
                'password' => $plainPassword,
                'password_changed' => false,

                // ── GEO: geography lives on the user, not the student
                'county_id' => $data->county_id,
                'constituency_id' => $data->constituency_id,
                'ward_id' => $data->ward_id,
                'location_id' => $data->location_id,
            ]);

            $user->assignRole(User::ROLE_STUDENT);

            // 2. Student profile (no geography)
            /** @var Student $student */
            $student = $user->student()->create([
                'admission_number' => $data->admission_number,
                'admission_date' => $data->admission_date,
                'date_of_birth' => $data->date_of_birth,
                'nationality' => $data->nationality,
                'citizenship' => $data->citizenship,
                'residential_address' => $data->residential_address,
                'student_status' => $data->student_status,
            ]);

            // 3. Institution-specific enrolment
            if ($this->isSchoolLevel($level)) {
                $this->createClassEnrolment($student, $data);
            } elseif ($this->isTertiaryLevel($level)) {
                $this->createProgrammeEnrolment($student, $data);
            }

            return [
                'student' => $student->load($this->studentRelationships()),
                'plain_password' => $plainPassword,
            ];
        });
    }

    /*
    |--------------------------------------------------------------------------
    | Update
    |--------------------------------------------------------------------------
    */

    /**
     * @param array<string, mixed> $data
     */
    public function update(Student $student, array $data): Student
    {
        $level = $this->institutionLevel();

        $this->assertValidUpdateInputs($level, $data);

        return DB::transaction(function () use ($student, $data, $level): Student {
            // 1. User identity (incl. optional geography)
            $student->user?->update(collect($data)->only([
                'first_name',
                'middle_name',
                'last_name',
                'email',
                'phone',
                'gender',

                // ── GEO: geography lives on the user, not the student
                'county_id',
                'constituency_id',
                'ward_id',
                'location_id',
            ])->all());

            // 2. Student profile (no geography)
            $student->update(collect($data)->only([
                'admission_number',
                'admission_date',
                'date_of_birth',
                'nationality',
                'citizenship',
                'residential_address',
                'student_status',
            ])->all());

            // 3. Institution-specific enrolment
            if ($this->isSchoolLevel($level)) {
                $this->updateClassEnrolment($student, $data);
            } elseif ($this->isTertiaryLevel($level)) {
                $this->updateProgrammeEnrolment($student, $data);
            }

            // 4. Reload applicable relationships
            return $student->fresh($this->studentRelationships());
        });
    }

    /*
    |--------------------------------------------------------------------------
    | Delete / Restore / Force Delete
    |--------------------------------------------------------------------------
    */

    public function delete(Student $student, ?User $actor = null): void
    {
        if (
            $actor !== null
            && $student->user_id !== null
            && $actor->is($student->user)
        ) {
            throw new \DomainException(
                'A student cannot delete their own account.'
            );
        }

        DB::transaction(function () use ($student): void {
            $student->delete();
            $student->user?->delete();
        });
    }

    public function restore(Student $student): Student
    {
        DB::transaction(function () use ($student): void {
            $student->restore();
            $student->user?->restore();
        });

        return $student->fresh($this->studentRelationships());
    }

    public function forceDelete(Student $student): void
    {
        DB::transaction(function () use ($student): void {
            $student->forceDelete();
            $student->user?->forceDelete();
        });
    }

    /*
    |--------------------------------------------------------------------------
    | Form Options
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<string, mixed>
     */
    public function formOptions(): array
    {
        $level = $this->institutionLevel();

        $isSchool = $this->isSchoolLevel($level);
        $isTertiary = $this->isTertiaryLevel($level);

        return [
            'institution_level' => $level,
            'is_school_level' => $isSchool,
            'is_tertiary_level' => $isTertiary,

            'genders' => $this->genderOptions(),
            'statuses' => $this->statusOptions(),

            // School-specific
            'classes' => $isSchool ? $this->classes() : [],
            'streams' => $isSchool ? $this->streams() : [],
            'subjects' => $isSchool ? $this->subjects() : [],

            // Tertiary-specific
            'programmes' => $isTertiary ? $this->programmes() : [],
            'courses' => $isTertiary ? $this->courses() : [],
            'units' => $isTertiary ? $this->units() : [],

            // Shared
            'academic_years' => $this->academicYears(),

            // ── GEO: county list only; children fetched dynamically
            'counties' => $this->counties(),
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Status Options
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<int, array{value: string, label: string}>
     */
    public function statusOptions(): array
    {
        return collect([
            'active',
            'inactive',
            'graduated',
            'transferred',
            'withdrawn',
        ])->map(fn(string $status): array => [
                'value' => $status,
                'label' => Str::headline($status),
            ])->values()->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Gender Options
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<int, array{value: string, label: string}>
     */
    private function genderOptions(): array
    {
        return collect(User::GENDERS)
            ->map(fn(string $gender): array => [
                'value' => $gender,
                'label' => Str::headline($gender),
            ])
            ->values()
            ->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Geography Options
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<int, array{value: int, label: string}>
     */
    private function counties(): array
    {
        return County::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($county): array => [
                'value' => $county->id,
                'label' => $county->name,
            ])
            ->all();
    }

    /*
    |--------------------------------------------------------------------------
    | School Form Options
    |--------------------------------------------------------------------------
    */

    private function classes(): array
    {
        return ClassModel::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($class): array => [
                'value' => $class->id,
                'label' => $class->name,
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
            ->map(fn($item): array => [
                'value' => $item->id,
                'label' => "{$item->class->name} - {$item->stream->name}",
            ])
            ->all();
    }

    private function subjects(): array
    {
        return Subject::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($subject): array => [
                'value' => $subject->id,
                'label' => $subject->name,
            ])
            ->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Tertiary Form Options
    |--------------------------------------------------------------------------
    */

    private function programmes(): array
    {
        return Programme::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($programme): array => [
                'value' => $programme->id,
                'label' => $programme->name,
            ])
            ->all();
    }

    private function courses(): array
    {
        return Course::query()
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($course): array => [
                'value' => $course->id,
                'label' => $course->name,
            ])
            ->all();
    }

    private function units(): array
    {
        return Unit::query()
            ->orderBy('code')
            ->get(['id', 'code', 'name'])
            ->map(fn($unit): array => [
                'value' => $unit->id,
                'label' => trim(
                    ($unit->code ?? '') . ' — ' . $unit->name,
                    ' —'
                ),
            ])
            ->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Shared Academic Options
    |--------------------------------------------------------------------------
    */

    private function academicYears(): array
    {
        return AcademicYear::query()
            ->orderByDesc('id')
            ->get(['id', 'code'])
            ->map(fn($year): array => [
                'value' => $year->id,
                'label' => $year->code,
            ])
            ->all();
    }

    /*
    |--------------------------------------------------------------------------
    | School Branch: Create Enrolment
    |--------------------------------------------------------------------------
    */

    private function createClassEnrolment(
        Student $student,
        StudentData $data
    ): void {
        /** @var StudentClassEnrolment $enrolment */
        $enrolment = $student->classEnrolments()->create([
            'academic_year_id' => $data->academic_year_id,
            'class_id' => $data->class_id,
            'class_stream_id' => $data->class_stream_id,
            'enrolment_date' => now()->toDateString(),
            'status' => 'enrolled',
        ]);

        foreach ($data->subject_ids as $subjectId) {
            StudentSubject::create([
                'student_class_enrolment_id' => $enrolment->id,
                'subject_id' => $subjectId,
                'status' => 'active',
                'selected_at' => now()->toDateString(),
            ]);
        }
    }

    /*
    |--------------------------------------------------------------------------
    | School Branch: Update Enrolment
    |--------------------------------------------------------------------------
    */

    /**
     * @param array<string, mixed> $data
     */
    private function updateClassEnrolment(
        Student $student,
        array $data
    ): void {
        /** @var StudentClassEnrolment|null $enrolment */
        $enrolment = $student->classEnrolments()
            ->whereIn('status', ['enrolled', 'repeated'])
            ->latest('id')
            ->first();

        if (!$enrolment) {
            $enrolment = $student->classEnrolments()->create([
                'academic_year_id' => $data['academic_year_id'] ?? null,
                'class_id' => $data['class_id'] ?? null,
                'class_stream_id' => $data['class_stream_id'] ?? null,
                'enrolment_date' => now()->toDateString(),
                'status' => 'enrolled',
            ]);
        } else {
            $enrolment->update(collect($data)->only([
                'academic_year_id',
                'class_id',
                'class_stream_id',
            ])->all());
        }

        if (
            array_key_exists('subject_ids', $data)
            && is_array($data['subject_ids'])
        ) {
            $enrolment->studentSubjects()->delete();

            foreach ($data['subject_ids'] as $subjectId) {
                StudentSubject::create([
                    'student_class_enrolment_id' => $enrolment->id,
                    'subject_id' => (int) $subjectId,
                    'status' => 'active',
                    'selected_at' => now()->toDateString(),
                ]);
            }
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Tertiary Branch: Create Enrolment
    |--------------------------------------------------------------------------
    */

    private function createProgrammeEnrolment(
        Student $student,
        StudentData $data
    ): void {
        /** @var StudentProgrammeEnrolment $enrolment */
        $enrolment = $student->programmeEnrolments()->create([
            'programme_id' => $data->programme_id,
            'course_id' => $data->course_id,
            'academic_year_id' => $data->academic_year_id,
            'enrolment_date' => now()->toDateString(),
            'expected_completion_date' => null,
            'status' => 'enrolled',
        ]);

        foreach ($data->unit_ids as $unitId) {
            StudentUnit::create([
                'student_programme_enrolment_id' => $enrolment->id,
                'unit_id' => $unitId,
                'academic_period_id' => $data->academic_year_id,
                'attempt_number' => 1,
                'status' => 'registered',
                'registered_at' => now()->toDateString(),
            ]);
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Tertiary Branch: Update Enrolment
    |--------------------------------------------------------------------------
    */

    /**
     * @param array<string, mixed> $data
     */
    private function updateProgrammeEnrolment(
        Student $student,
        array $data
    ): void {
        /** @var StudentProgrammeEnrolment|null $enrolment */
        $enrolment = $student->programmeEnrolments()
            ->whereIn('status', ['enrolled', 'deferred'])
            ->latest('id')
            ->first();

        if (!$enrolment) {
            $enrolment = $student->programmeEnrolments()->create([
                'programme_id' => $data['programme_id'] ?? null,
                'course_id' => $data['course_id'] ?? null,
                'academic_year_id' => $data['academic_year_id'] ?? null,
                'enrolment_date' => now()->toDateString(),
                'status' => 'enrolled',
            ]);
        } else {
            $enrolment->update(collect($data)->only([
                'programme_id',
                'course_id',
                'academic_year_id',
            ])->all());
        }

        if (
            array_key_exists('unit_ids', $data)
            && is_array($data['unit_ids'])
        ) {
            $enrolment->studentUnits()->delete();

            foreach ($data['unit_ids'] as $unitId) {
                StudentUnit::create([
                    'student_programme_enrolment_id' => $enrolment->id,
                    'unit_id' => (int) $unitId,
                    'academic_period_id' => $data['academic_year_id'] ?? null,
                    'attempt_number' => 1,
                    'status' => 'registered',
                    'registered_at' => now()->toDateString(),
                ]);
            }
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Create Validation
    |--------------------------------------------------------------------------
    */

    private function assertValidLevelInputs(
        string $level,
        StudentData $data
    ): void {
        if ($this->isSchoolLevel($level)) {
            if ($data->class_id === null || $data->academic_year_id === null) {
                throw new InvalidArgumentException(
                    'Class and academic year are required for '
                    . User::institutionLevelLabel($level)
                    . ' students.'
                );
            }

            if ($data->programme_id !== null || $data->course_id !== null) {
                throw new InvalidArgumentException(
                    'Programme / course are not valid for '
                    . User::institutionLevelLabel($level)
                    . ' students.'
                );
            }

            return;
        }

        if ($this->isTertiaryLevel($level)) {
            if ($data->programme_id === null) {
                throw new InvalidArgumentException(
                    'A programme is required for '
                    . User::institutionLevelLabel($level)
                    . ' students.'
                );
            }

            if ($data->class_id !== null || $data->class_stream_id !== null) {
                throw new InvalidArgumentException(
                    'Class / stream are not valid for '
                    . User::institutionLevelLabel($level)
                    . ' students.'
                );
            }

            return;
        }

        throw new InvalidArgumentException(
            "Unknown institution level `{$level}`."
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Update Validation
    |--------------------------------------------------------------------------
    */

    /**
     * @param array<string, mixed> $data
     */
    private function assertValidUpdateInputs(
        string $level,
        array $data
    ): void {
        if ($this->isSchoolLevel($level)) {
            if (!empty($data['programme_id'])) {
                throw new InvalidArgumentException(
                    'Programme is not valid for '
                    . User::institutionLevelLabel($level)
                    . ' students.'
                );
            }

            if (!empty($data['course_id'])) {
                throw new InvalidArgumentException(
                    'Course is not valid for '
                    . User::institutionLevelLabel($level)
                    . ' students.'
                );
            }

            return;
        }

        if ($this->isTertiaryLevel($level)) {
            if (!empty($data['class_id'])) {
                throw new InvalidArgumentException(
                    'Class is not valid for '
                    . User::institutionLevelLabel($level)
                    . ' students.'
                );
            }

            if (!empty($data['class_stream_id'])) {
                throw new InvalidArgumentException(
                    'Stream is not valid for '
                    . User::institutionLevelLabel($level)
                    . ' students.'
                );
            }

            return;
        }

        throw new InvalidArgumentException(
            "Unknown institution level `{$level}`."
        );
    }
}