<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use Illuminate\Http\Request;

final readonly class StudentData
{
    /**
     * @param  array<int, array<string, mixed>>  $guardians
     * @param  array<int, int>  $subject_ids   // primary/secondary only
     * @param  array<int, int>  $unit_ids      // college/university only
     */
    public function __construct(
        // user identity
        public string $first_name,
        public ?string $middle_name,
        public string $last_name,
        public string $email,
        public ?string $phone,
        public ?string $gender,

        // student profile
        public string $admission_number,
        public ?string $admission_date,
        public ?string $date_of_birth,
        public ?string $nationality,
        public ?string $citizenship,
        public ?string $residential_address,
        public string $student_status,

        // ── GEO: optional geography (County → Constituency → Ward → Location)
        public ?int $county_id,
        public ?int $constituency_id,
        public ?int $ward_id,
        public ?int $location_id,

        // school branch (primary/secondary)
        public ?int $class_id,
        public ?int $class_stream_id,
        public ?int $academic_year_id,
        public ?int $curriculum_id,
        public ?int $pathway_id,

        // tertiary branch (college/university)
        public ?int $programme_id,
        public ?int $course_id,

        // optional selections
        public array $subject_ids = [],
        public array $unit_ids = [],

        // guardians
        public array $guardians = [],
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        return new self(
            first_name: (string) $request->input('first_name', ''),
            middle_name: self::nullableString($request->input('middle_name')),
            last_name: (string) $request->input('last_name', ''),
            email: (string) $request->input('email', ''),
            phone: self::nullableString($request->input('phone')),
            gender: self::nullableString($request->input('gender')),

            admission_number: (string) $request->input('admission_number', ''),
            admission_date: self::nullableString($request->input('admission_date')),
            date_of_birth: self::nullableString($request->input('date_of_birth')),
            nationality: self::nullableString($request->input('nationality')),
            citizenship: self::nullableString($request->input('citizenship')),
            residential_address: self::nullableString($request->input('residential_address')),
            student_status: (string) $request->input('student_status', 'active'),

            // ── GEO
            county_id: self::nullableInt($request->input('county_id')),
            constituency_id: self::nullableInt($request->input('constituency_id')),
            ward_id: self::nullableInt($request->input('ward_id')),
            location_id: self::nullableInt($request->input('location_id')),

            class_id: self::nullableInt($request->input('class_id')),
            class_stream_id: self::nullableInt($request->input('class_stream_id')),
            academic_year_id: self::nullableInt($request->input('academic_year_id')),
            curriculum_id: self::nullableInt($request->input('curriculum_id')),
            pathway_id: self::nullableInt($request->input('pathway_id')),

            programme_id: self::nullableInt($request->input('programme_id')),
            course_id: self::nullableInt($request->input('course_id')),

            subject_ids: self::intList($request->input('subject_ids', [])),
            unit_ids: self::intList($request->input('unit_ids', [])),

            guardians: self::guardianList($request->input('guardians', [])),
        );
    }

    private static function nullableString(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $value = trim((string) $value);

        return $value === '' ? null : $value;
    }

    private static function nullableInt(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }

        return (int) $value;
    }

    /**
     * @return array<int, int>
     */
    private static function intList(mixed $value): array
    {
        if (!is_array($value)) {
            return [];
        }

        return array_values(array_map('intval', $value));
    }

    /**
     * Normalize the guardians payload. Field names here are what the
     * frontend sends (is_primary_contact / can_collect); the service maps
     * them to the pivot columns (is_primary / can_pickup_student).
     *
     * @return array<int, array<string, mixed>>
     */
    private static function guardianList(mixed $value): array
    {
        if (!is_array($value)) {
            return [];
        }

        return collect($value)
            ->filter(fn($g) => is_array($g))
            ->map(fn(array $g) => [
                'id' => isset($g['id']) && $g['id'] !== '' ? (int) $g['id'] : null,
                'first_name' => (string) ($g['first_name'] ?? ''),
                'middle_name' => self::nullableString($g['middle_name'] ?? null),
                'last_name' => (string) ($g['last_name'] ?? ''),
                'relationship' => (string) ($g['relationship'] ?? ''),
                'phone' => (string) ($g['phone'] ?? ''),
                'alternative_phone' => self::nullableString($g['alternative_phone'] ?? null),
                'email' => self::nullableString($g['email'] ?? null),
                'occupation' => self::nullableString($g['occupation'] ?? null),
                'residential_address' => self::nullableString($g['residential_address'] ?? null),
                'is_primary_contact' => (bool) ($g['is_primary_contact'] ?? false),
                'is_emergency_contact' => (bool) ($g['is_emergency_contact'] ?? false),
                'can_collect' => (bool) ($g['can_collect'] ?? false),
            ])
            ->values()
            ->all();
    }
}