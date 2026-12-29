<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use Illuminate\Http\Request;

final readonly class StudentFilters
{
    public function __construct(
        public string $search = '',
        public string $status = '',
        public string $gender = '',
        public string $enrolmentStatus = '',
        public string $trashed = '',
        public string $sort = 'created_at',
        public string $dir = 'desc',
        public int $perPage = 15,

        // Geography filters
        public ?int $countyId = null,
        public ?int $constituencyId = null,
        public ?int $wardId = null,
        public ?int $locationId = null,

        // Enrolment filters (class / stream / curriculum / pathway / academic year)
        public ?int $academicYearId = null,
        public ?int $classId = null,
        public ?int $classStreamId = null,
        public ?int $curriculumId = null,
        public ?int $pathwayId = null,
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        $sort = (string) $request->input('sort', 'created_at');

        if (!in_array($sort, ['created_at', 'name', 'admission_number', 'student_status'], true)) {
            $sort = 'created_at';
        }

        return new self(
            search: (string) $request->input('search', ''),
            status: (string) $request->input('status', ''),
            gender: (string) $request->input('gender', ''),
            enrolmentStatus: (string) $request->input('enrolment_status', ''),
            trashed: (string) $request->input('trashed', ''),
            sort: $sort,
            dir: $request->input('dir') === 'asc' ? 'asc' : 'desc',
            perPage: max(1, min(100, (int) $request->input('per_page', 15))),

            countyId: self::nullableInt($request->input('county_id')),
            constituencyId: self::nullableInt($request->input('constituency_id')),
            wardId: self::nullableInt($request->input('ward_id')),
            locationId: self::nullableInt($request->input('location_id')),

            academicYearId: self::nullableInt($request->input('academic_year_id')),
            classId: self::nullableInt($request->input('class_id')),
            classStreamId: self::nullableInt($request->input('class_stream_id')),
            curriculumId: self::nullableInt($request->input('curriculum_id')),
            pathwayId: self::nullableInt($request->input('pathway_id')),
        );
    }

    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'status' => $this->status,
            'gender' => $this->gender,
            'enrolment_status' => $this->enrolmentStatus,
            'trashed' => $this->trashed,
            'sort' => $this->sort,
            'dir' => $this->dir,
            'per_page' => $this->perPage,

            'county_id' => $this->countyId,
            'constituency_id' => $this->constituencyId,
            'ward_id' => $this->wardId,
            'location_id' => $this->locationId,

            'academic_year_id' => $this->academicYearId,
            'class_id' => $this->classId,
            'class_stream_id' => $this->classStreamId,
            'curriculum_id' => $this->curriculumId,
            'pathway_id' => $this->pathwayId,
        ];
    }

    /**
     * @return array<string, int>
     */
    public function geographyFilters(): array
    {
        return array_filter(
            [
                'county_id' => $this->countyId,
                'constituency_id' => $this->constituencyId,
                'ward_id' => $this->wardId,
                'location_id' => $this->locationId,
            ],
            static fn(?int $value): bool => $value !== null,
        );
    }

    /**
     * @return array<string, int>
     */
    public function enrolmentFilters(): array
    {
        return array_filter(
            [
                'academic_year_id' => $this->academicYearId,
                'class_id' => $this->classId,
                'class_stream_id' => $this->classStreamId,
                'curriculum_id' => $this->curriculumId,
                'pathway_id' => $this->pathwayId,
            ],
            static fn(?int $value): bool => $value !== null,
        );
    }

    public function hasEnrolmentFilters(): bool
    {
        return $this->academicYearId !== null
            || $this->classId !== null
            || $this->classStreamId !== null
            || $this->curriculumId !== null
            || $this->pathwayId !== null
            || $this->enrolmentStatus !== '';
    }

    private static function nullableInt(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }

        return (int) $value;
    }
}