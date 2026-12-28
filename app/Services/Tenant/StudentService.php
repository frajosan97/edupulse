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
use App\Models\Curriculum;
use App\Models\Guardian;
use App\Models\Location;
use App\Models\Pathway;
use App\Models\Programme;
use App\Models\SchoolProfile;
use App\Models\Student;
use App\Models\StudentClassEnrolment;
use App\Models\StudentProgrammeEnrolment;
use App\Models\StudentSubject;
use App\Models\Subject;
use App\Models\Unit;
use App\Models\User;
use App\Models\Ward;
use Carbon\Carbon;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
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

    /**
     * Whether this institution supports class enrolment (primary / secondary).
     */
    public function supportsClassEnrolment(): bool
    {
        return $this->isSchoolLevel();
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

    /* ────────────────────────────────────────────────────────────────────
     | Student relationships
     | ──────────────────────────────────────────────────────────────────── */

    /**
     * Lightweight relationship set — used on index and as the base for
     * show/edit (which call loadStudentRelationships to add heavy subrelations).
     *
     * @return array<int, string>
     */
    private function studentRelationships(): array
    {
        $relations = [
            'user',
            'user.county:id,name',
            'user.constituency:id,name',
            'user.ward:id,name',
            'user.location:id,name',

            // Guardians (shared with every level)
            'guardians.user',

            // Exams — summary + per-subject breakdown live here
            'examMarks.exam',
            'examMarks.exam.academicYear',
        ];

        if ($this->isSchoolLevel()) {
            return array_merge($relations, [
                'classEnrolments.class.curriculum',
                'classEnrolments.classStream.stream',
                'classEnrolments.academicYear',
                'classEnrolments.pathway',
                'classEnrolments.studentSubjects.subject',
            ]);
        }

        if ($this->isTertiaryLevel()) {
            return array_merge($relations, [
                'programmeEnrolments.programme',
                'programmeEnrolments.course',
                'programmeEnrolments.academicYear',
                'programmeEnrolments.studentUnits.unit',
                'programmeEnrolments.studentUnits.academicPeriod',
            ]);
        }

        return $relations;
    }

    public function loadStudentRelationships(Student $student): Student
    {
        return $student->load(array_merge(
            $this->studentRelationships(),
            [
                // Heavy only on show/edit — index doesn't need the item rows
                'examMarks.items.markable',
            ],
        ));
    }

    /* ────────────────────────────────────────────────────────────────────
     | Index
     | ──────────────────────────────────────────────────────────────────── */

    public function paginate(StudentFilters $filters): LengthAwarePaginator
    {
        $hasGeographyFilter = $filters->countyId !== null
            || $filters->constituencyId !== null
            || $filters->wardId !== null
            || $filters->locationId !== null;

        return Student::query()
            ->with($this->studentRelationships())
            ->when(
                $filters->search !== '',
                fn($q) => $q->search($filters->search)
            )
            ->when(
                $filters->status !== '',
                fn($q) => $q->where('student_status', $filters->status)
            )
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

    /**
     * Options for the bulk class-assignment modal.
     * Returns null for non-school institutions.
     */
    public function bulkAssignOptions(): ?array
    {
        if (!$this->isSchoolLevel()) {
            return null;
        }

        $academicYears = AcademicYear::query()
            ->orderByDesc('id')
            ->get(['id', 'name'])
            ->map(fn($year) => [
                'id' => $year->id,
                'name' => $year->name,
            ])
            ->values();

        $classes = ClassModel::query()
            ->with([
                'classStreams' => fn($query) => $query
                    ->where('is_active', true)
                    ->with('stream:id,name')
                    ->orderBy('id'),
            ])
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(fn($class) => [
                'id' => $class->id,
                'name' => $class->name,
                'class_streams' => $class->classStreams
                    ->map(fn(ClassStream $classStream) => [
                        'id' => $classStream->id,
                        'name' => $classStream->stream?->name ?? 'Unnamed stream',
                        'capacity' => $classStream->capacity,
                        'available_slots' => $classStream->available_slots,
                        'is_full' => $classStream->is_full,
                    ])
                    ->values(),
            ])
            ->values();

        return [
            'academicYears' => $academicYears,
            'classes' => $classes,
        ];
    }

    /* ────────────────────────────────────────────────────────────────────
     | Bulk class assignment
     | ──────────────────────────────────────────────────────────────────── */

    /**
     * Bulk-assign active students to a class (and optional stream) for a year.
     *
     * @param  array<int, int>  $studentIds
     * @return array{assigned: int, skipped: int}
     *
     * @throws ValidationException
     */
    public function bulkAssignClass(
        array $studentIds,
        int $academicYearId,
        int $classId,
        ?int $classStreamId = null,
    ): array {
        $assigned = 0;
        $skipped = 0;

        DB::transaction(function () use ($studentIds, $academicYearId, $classId, $classStreamId, &$assigned, &$skipped): void {
            // ---------------------------------------------------------
            // Validate academic year
            // ---------------------------------------------------------

            $academicYear = AcademicYear::query()
                ->lockForUpdate()
                ->find($academicYearId);

            if (!$academicYear) {
                throw ValidationException::withMessages([
                    'academic_year_id' => __(
                        'The selected academic year is unavailable.'
                    ),
                ]);
            }

            // ---------------------------------------------------------
            // Validate class
            // ---------------------------------------------------------

            $class = ClassModel::query()
                ->lockForUpdate()
                ->find($classId);

            if (!$class) {
                throw ValidationException::withMessages([
                    'class_id' => __(
                        'The selected class is unavailable.'
                    ),
                ]);
            }

            // ---------------------------------------------------------
            // Validate optional class stream
            // ---------------------------------------------------------

            $classStream = null;

            if ($classStreamId !== null) {
                $classStream = ClassStream::query()
                    ->where('class_id', $classId)
                    ->where('is_active', true)
                    ->lockForUpdate()
                    ->find($classStreamId);

                if (!$classStream) {
                    throw ValidationException::withMessages([
                        'class_stream_id' => __(
                            'The selected stream is inactive or does not belong to the selected class.'
                        ),
                    ]);
                }
            }

            // ---------------------------------------------------------
            // Load and validate selected students
            // ---------------------------------------------------------

            $students = Student::query()
                ->with('user:id,name')
                ->whereIn('id', $studentIds)
                ->where('student_status', 'active')
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($students->count() !== count($studentIds)) {
                throw ValidationException::withMessages([
                    'student_ids' => __(
                        'Some selected students are inactive or unavailable.'
                    ),
                ]);
            }

            // ---------------------------------------------------------
            // Check existing active enrolments and assign
            // ---------------------------------------------------------

            foreach ($students as $student) {
                $existingEnrolment = StudentClassEnrolment::query()
                    ->where('student_id', $student->id)
                    ->where('academic_year_id', $academicYearId)
                    ->whereIn('status', [
                        'enrolled',
                        'repeated',
                    ])
                    ->lockForUpdate()
                    ->first();

                if ($existingEnrolment) {
                    $sameClass = (int) $existingEnrolment->class_id === $classId;
                    $sameStream = $existingEnrolment->class_stream_id === $classStreamId;

                    if ($sameClass && $sameStream) {
                        $skipped++;

                        continue;
                    }

                    throw ValidationException::withMessages([
                        'student_ids' => __(
                            ':student already has an active class enrolment for the selected academic year.',
                            [
                                'student' => $student->user?->name
                                    ?? $student->admission_number,
                            ]
                        ),
                    ]);
                }

                // -----------------------------------------------------
                // Check stream capacity
                // -----------------------------------------------------

                if ($classStream !== null && $classStream->capacity !== null) {
                    $enrolledCount = StudentClassEnrolment::query()
                        ->where('class_stream_id', $classStream->id)
                        ->whereIn('status', [
                            'enrolled',
                            'repeated',
                        ])
                        ->count();

                    if ($enrolledCount >= $classStream->capacity) {
                        throw ValidationException::withMessages([
                            'class_stream_id' => __(
                                'The selected stream has reached its capacity.'
                            ),
                        ]);
                    }
                }

                // -----------------------------------------------------
                // Create enrolment
                // -----------------------------------------------------

                StudentClassEnrolment::create([
                    'student_id' => $student->id,
                    'academic_year_id' => $academicYearId,
                    'class_id' => $classId,
                    'class_stream_id' => $classStreamId,
                    'enrolment_date' => now()->toDateString(),
                    'status' => 'enrolled',
                ]);

                $assigned++;
            }
        });

        return [
            'assigned' => $assigned,
            'skipped' => $skipped,
        ];
    }

    /* ────────────────────────────────────────────────────────────────────
     | Create
     | ──────────────────────────────────────────────────────────────────── */

    /**
     * @return array{student: Student, plain_password: string}
     */
    public function create(StudentData $data): array
    {
        $level = $this->institutionLevel();

        $this->assertValidLevelInputs($level, $data);

        $plainPassword = $data->admission_number;

        return DB::transaction(function () use ($data, $level, $plainPassword): array {
            // 1. User identity
            /** @var User $user */
            $user = User::query()->create([
                'username' => $data->admission_number,
                'first_name' => $data->first_name,
                'middle_name' => $data->middle_name,
                'last_name' => $data->last_name,
                'email' => $this->generateStudentEmail($data),
                'phone' => $data->phone,
                'gender' => $data->gender,
                'status' => User::STATUS_ACTIVE,
                'password' => $plainPassword,
                'password_changed' => false,

                'county_id' => $data->county_id,
                'constituency_id' => $data->constituency_id,
                'ward_id' => $data->ward_id,
                'location_id' => $data->location_id,
            ]);

            // 2. Mark student verified
            $user->markEmailAsVerified();

            // 3. Assign student role
            $user->assignRole(User::ROLE_STUDENT);

            // 4. Student profile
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

            // 5. Institution-specific enrolment
            if ($this->isSchoolLevel($level)) {
                $this->createClassEnrolment($student, $data);
            } elseif ($this->isTertiaryLevel($level)) {
                $this->createProgrammeEnrolment($student, $data);
            }

            // 6. Guardians
            if ($data->guardians !== []) {
                $this->syncGuardians($student, $data->guardians);
            }

            return [
                'student' => $student->load($this->studentRelationships()),
                'plain_password' => $plainPassword,
            ];
        });
    }

    /* ────────────────────────────────────────────────────────────────────
     | Update
     | ──────────────────────────────────────────────────────────────────── */

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Student $student, array $data): Student
    {
        $level = $this->institutionLevel();

        $this->assertValidUpdateInputs($level, $data);

        return DB::transaction(function () use ($student, $data, $level): Student {
            // 1. User identity (email is system-managed and never updated;
            //    username stays in sync with the admission number)
            $userPayload = collect($data)->only([
                'first_name',
                'middle_name',
                'last_name',
                'phone',
                'gender',
                'county_id',
                'constituency_id',
                'ward_id',
                'location_id',
            ])->all();

            if (!empty($data['admission_number'])) {
                $userPayload['username'] = $data['admission_number'];
            }

            $student->user?->update($userPayload);

            // 2. Student profile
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

            // 4. Guardians (only if key present)
            if (array_key_exists('guardians', $data) && is_array($data['guardians'])) {
                $this->syncGuardians($student, $data['guardians']);
            }

            // 5. Reload
            return $student->fresh($this->studentRelationships());
        });
    }

    /* ────────────────────────────────────────────────────────────────────
     | Guardians
     | ──────────────────────────────────────────────────────────────────── */

    /**
     * Sync guardians for a student.
     *
     * @param  array<int, array<string, mixed>>  $guardians
     */
    private function syncGuardians(Student $student, array $guardians): void
    {
        // Normalize: only one primary.
        $primarySeen = false;
        foreach ($guardians as $i => $g) {
            if (!empty($g['is_primary_contact'])) {
                if ($primarySeen) {
                    $guardians[$i]['is_primary_contact'] = false;
                } else {
                    $primarySeen = true;
                }
            }
        }

        $attachedIds = [];

        foreach ($guardians as $payload) {
            $guardianId = $payload['id'] ?? null;

            /** @var Guardian|null $guardian */
            $guardian = $guardianId
                ? Guardian::query()->find($guardianId)
                : null;

            if ($guardian) {
                $guardian->user?->update([
                    'first_name' => $payload['first_name'] ?? $guardian->user->first_name,
                    'middle_name' => $payload['middle_name'] ?? null,
                    'last_name' => $payload['last_name'] ?? $guardian->user->last_name,
                    'email' => $payload['email'] ?? $guardian->user->email,
                    'phone' => $payload['phone'] ?? $guardian->user->phone,
                ]);

                $guardian->update([
                    'alternative_phone' => $payload['alternative_phone'] ?? null,
                    'occupation' => $payload['occupation'] ?? null,
                    'residential_address' => $payload['residential_address'] ?? null,
                ]);
            } else {
                $email = !empty($payload['email'])
                    ? $payload['email']
                    : $this->generateGuardianEmail($payload);

                /** @var User $user */
                $user = User::query()->create([
                    'username' => $this->generateGuardianUsername($payload),
                    'first_name' => $payload['first_name'] ?? '',
                    'middle_name' => $payload['middle_name'] ?? null,
                    'last_name' => $payload['last_name'] ?? '',
                    'email' => $email,
                    'phone' => $payload['phone'] ?? null,
                    'status' => User::STATUS_ACTIVE,
                    'email_verified_at' => Carbon::now(),
                    'password' => Str::password(12),
                    'password_changed' => false,
                ]);

                $user->assignRole(User::ROLE_PARENT);

                /** @var Guardian $guardian */
                $guardian = Guardian::query()->create([
                    'user_id' => $user->id,
                    'alternative_phone' => $payload['alternative_phone'] ?? null,
                    'occupation' => $payload['occupation'] ?? null,
                    'residential_address' => $payload['residential_address'] ?? null,
                ]);
            }

            $attachedIds[] = $guardian->id;

            $student->guardians()->syncWithoutDetaching([
                $guardian->id => [
                    'relationship' => $payload['relationship'] ?? null,
                    'is_primary' => (bool) ($payload['is_primary_contact'] ?? false),
                    'is_emergency_contact' => (bool) ($payload['is_emergency_contact'] ?? false),
                    'can_pickup_student' => (bool) ($payload['can_collect'] ?? false),
                    'receives_academic_notifications' => true,
                    'receives_financial_notifications' => true,
                ],
            ]);
        }

        $currentIds = $student->guardians()->pluck('guardians.id')->all();
        $toDetach = array_values(array_diff($currentIds, $attachedIds));

        if ($toDetach !== []) {
            $student->guardians()->detach($toDetach);
        }
    }

    private function generateGuardianEmail(array $payload): string
    {
        $base = Str::slug(
            trim(($payload['first_name'] ?? '') . ' ' . ($payload['last_name'] ?? '')),
            '.',
        ) ?: 'guardian';

        $domain = 'guardian.local';
        $candidate = "{$base}@{$domain}";
        $i = 1;

        while (User::query()->where('email', $candidate)->exists()) {
            $candidate = "{$base}{$i}@{$domain}";
            $i++;
        }

        return $candidate;
    }

    /**
     * Generate a unique username for a guardian, based on their name.
     */
    private function generateGuardianUsername(array $payload): string
    {
        $base = Str::slug(
            trim(($payload['first_name'] ?? '') . ' ' . ($payload['last_name'] ?? '')),
            '.',
        ) ?: 'guardian';

        $candidate = $base;
        $i = 1;

        while (User::query()->where('username', $candidate)->exists()) {
            $candidate = "{$base}{$i}";
            $i++;
        }

        return $candidate;
    }

    /**
     * Generate a system-managed email for a student.
     *
     * Prefers the admission number as the local part (guaranteed unique,
     * meaningful for the institution) and falls back to a name slug when
     * the admission number is missing.
     */
    private function generateStudentEmail(StudentData $data): string
    {
        $admissionNumber = trim((string) ($data->admission_number ?? ''));

        if ($admissionNumber !== '') {
            // Normalize to a safe local-part: lowercase alphanumerics + dots/dashes.
            $base = Str::slug($admissionNumber, '.') ?: 'student';
        } else {
            $base = Str::slug(
                trim(($data->first_name ?? '') . ' ' . ($data->last_name ?? '')),
                '.',
            ) ?: 'student';
        }

        $domain = 'student.local';
        $candidate = "{$base}@{$domain}";
        $i = 1;

        while (User::query()->where('email', $candidate)->exists()) {
            $candidate = "{$base}{$i}@{$domain}";
            $i++;
        }

        return $candidate;
    }

    /* ────────────────────────────────────────────────────────────────────
     | Delete / Restore / Force Delete
     | ──────────────────────────────────────────────────────────────────── */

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
            $student->guardians()->detach();
            $student->forceDelete();
            $student->user?->forceDelete();
        });
    }

    /* ────────────────────────────────────────────────────────────────────
     | Form options
     | ──────────────────────────────────────────────────────────────────── */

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

            // School branch
            'classes' => $isSchool ? $this->classes() : [],
            'streams' => $isSchool ? $this->streams() : [],
            'curricula' => $isSchool ? $this->curricula() : [],
            'pathways' => $isSchool ? $this->pathways() : [],

            // Tertiary branch
            'programmes' => $isTertiary ? $this->programmes() : [],
            'courses' => $isTertiary ? $this->courses() : [],

            // Shared
            'academic_years' => $this->academicYears(),
            'counties' => $this->counties(),
        ];
    }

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

    /**
     * @return array<int, array{value: int, label: string, curriculum_id: ?int, curriculum_code: ?string}>
     */
    private function classes(): array
    {
        return ClassModel::query()
            ->with('curriculum:id,name,code')
            ->orderBy('level_order')
            ->get()
            ->map(fn($class): array => [
                'value' => $class->id,
                'label' => $class->name,
                'curriculum_id' => $class->curriculum_id,
                'curriculum_code' => $class->curriculum?->code,
            ])
            ->all();
    }

    /**
     * @return array<int, array{value: int, label: string}>
     */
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

    /**
     * @return array<int, array{value: int, label: string, code: ?string, requires_pathway: bool}>
     */
    private function curricula(): array
    {
        return Curriculum::query()
            ->orderBy('name')
            ->get(['id', 'name', 'code'])
            ->map(fn($c): array => [
                'value' => $c->id,
                'label' => $c->code ? "{$c->name} ({$c->code})" : $c->name,
                'code' => $c->code,
                'requires_pathway' => strcasecmp((string) $c->code, 'CBC') === 0,
            ])
            ->all();
    }

    /**
     * @return array<int, array{value: int, label: string, curriculum_id: ?int}>
     */
    private function pathways(): array
    {
        return Pathway::query()
            ->orderBy('name')
            ->get(['id', 'name', 'curriculum_id'])
            ->map(fn($p): array => [
                'value' => $p->id,
                'label' => $p->name,
                'curriculum_id' => $p->curriculum_id,
            ])
            ->all();
    }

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

    /* ────────────────────────────────────────────────────────────────────
     | School enrolment
     | ──────────────────────────────────────────────────────────────────── */

    private function createClassEnrolment(Student $student, StudentData $data): void
    {
        /** @var StudentClassEnrolment $enrolment */
        $enrolment = $student->classEnrolments()->create([
            'academic_year_id' => $data->academic_year_id,
            'class_id' => $data->class_id,
            'class_stream_id' => $data->class_stream_id,
            'pathway_id' => $data->pathway_id,
            'enrolment_date' => now()->toDateString(),
            'status' => 'enrolled',
        ]);

        $this->syncClassSubjects($enrolment, $data->pathway_id);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function updateClassEnrolment(Student $student, array $data): void
    {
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
                'pathway_id' => $this->normalizeNullableInt($data['pathway_id'] ?? null),
                'enrolment_date' => now()->toDateString(),
                'status' => 'enrolled',
            ]);
        } else {
            $enrolment->update(collect($data)->only([
                'academic_year_id',
                'class_id',
                'class_stream_id',
                'pathway_id',
            ])->all());
        }

        // Reload so the class/curriculum reflects any change before syncing.
        $enrolment->load('class.curriculum');
    }

    /**
     * Sync StudentSubject rows from the class's curriculum + the enrolment's
     * pathway.
     *
     * Idempotent: existing rows whose subject is still valid are kept (their
     * status/selected_at preserved); stale rows are deleted; missing rows
     * are created.
     *
     * @param  int|null  $pathwayId  Explicit pathway from the request. When
     *                               null, the enrolment's stored pathway is used.
     */
    private function syncClassSubjects(
        StudentClassEnrolment $enrolment,
        ?int $pathwayId = null,
    ): void {
        $enrolment->loadMissing('class.curriculum');

        $class = $enrolment->class;
        $curriculumId = $class?->curriculum_id;

        if (!$curriculumId) {
            // No curriculum configured → leave existing subjects untouched.
            return;
        }

        // Fall back to the enrolment's stored pathway when none was supplied.
        $pathwayId ??= $enrolment->pathway_id;

        // CBC curricula require a pathway; only then do we filter
        // pathway-scoped subjects out of the sync.
        $requiresPathway = strcasecmp((string) $class->curriculum?->code, 'CBC') === 0;

        $subjectIds = Subject::query()
            ->forSchoolSync($curriculumId, $pathwayId, $requiresPathway)
            ->pluck('id')
            ->all();

        $existing = $enrolment->studentSubjects()->pluck('subject_id')->all();

        $toAdd = array_values(array_diff($subjectIds, $existing));
        $toRemove = array_values(array_diff($existing, $subjectIds));

        if ($toRemove !== []) {
            $enrolment->studentSubjects()
                ->whereIn('subject_id', $toRemove)
                ->delete();
        }

        if ($toAdd !== []) {
            $now = now();

            StudentSubject::query()->insert(array_map(
                fn(int $subjectId): array => [
                    'student_class_enrolment_id' => $enrolment->id,
                    'subject_id' => $subjectId,
                    'status' => 'active',
                    'selected_at' => $now->toDateString(),
                    'created_at' => $now,
                    'updated_at' => $now,
                ],
                $toAdd,
            ));
        }
    }

    /* ────────────────────────────────────────────────────────────────────
     | Tertiary enrolment
     | ──────────────────────────────────────────────────────────────────── */

    /**
     * A student gets one programme enrolment per programme/course.
     * Units are registered through the student portal — the admin form only
     * records the enrolment itself.
     */
    private function createProgrammeEnrolment(Student $student, StudentData $data): void
    {
        $student->programmeEnrolments()->create([
            'programme_id' => $data->programme_id,
            'course_id' => $data->course_id,
            'academic_year_id' => $data->academic_year_id,
            'enrolment_date' => now()->toDateString(),
            'expected_completion_date' => null,
            'status' => 'enrolled',
        ]);
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function updateProgrammeEnrolment(Student $student, array $data): void
    {
        /** @var StudentProgrammeEnrolment|null $enrolment */
        $enrolment = $student->programmeEnrolments()
            ->whereIn('status', ['enrolled', 'deferred'])
            ->latest('id')
            ->first();

        if (!$enrolment) {
            $student->programmeEnrolments()->create([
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
    }

    /* ────────────────────────────────────────────────────────────────────
     | Create / Update validation
     | ──────────────────────────────────────────────────────────────────── */

    private function assertValidLevelInputs(string $level, StudentData $data): void
    {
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

            $class = ClassModel::query()
                ->with('curriculum:id,code')
                ->find($data->class_id);

            if (!$class) {
                throw new InvalidArgumentException(
                    'The selected class does not exist.'
                );
            }

            // If the request carries an explicit curriculum, it must match
            // the curriculum attached to the selected class.
            if (
                $data->curriculum_id !== null
                && $class->curriculum_id !== $data->curriculum_id
            ) {
                throw new InvalidArgumentException(
                    'The selected curriculum does not match the selected class.'
                );
            }

            // Pathway requirement: if the class's curriculum requires one,
            // it must be provided.
            if (
                strcasecmp((string) $class->curriculum?->code, 'CBC') === 0
                && $data->pathway_id === null
            ) {
                throw new InvalidArgumentException(
                    'A pathway is required for CBC classes.'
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

        throw new InvalidArgumentException("Unknown institution level `{$level}`.");
    }

    /**
     * @param  array<string, mixed>  $data
     */
    private function assertValidUpdateInputs(string $level, array $data): void
    {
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

            // Validate class / curriculum / pathway consistency when the
            // request carries a class_id.
            if (!empty($data['class_id'])) {
                $class = ClassModel::query()
                    ->with('curriculum:id,code')
                    ->find($data['class_id']);

                if (!$class) {
                    throw new InvalidArgumentException(
                        'The selected class does not exist.'
                    );
                }

                if (
                    !empty($data['curriculum_id'])
                    && $class->curriculum_id !== (int) $data['curriculum_id']
                ) {
                    throw new InvalidArgumentException(
                        'The selected curriculum does not match the selected class.'
                    );
                }

                if (
                    strcasecmp((string) $class->curriculum?->code, 'CBC') === 0
                    && empty($data['pathway_id'])
                ) {
                    throw new InvalidArgumentException(
                        'A pathway is required for CBC classes.'
                    );
                }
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

        throw new InvalidArgumentException("Unknown institution level `{$level}`.");
    }

    /* ────────────────────────────────────────────────────────────────────
     | Helpers
     | ──────────────────────────────────────────────────────────────────── */

    /**
     * Normalize a request value that may be an int, a numeric string,
     * an empty string, or null — into a nullable int.
     */
    private function normalizeNullableInt(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }

        return (int) $value;
    }
}