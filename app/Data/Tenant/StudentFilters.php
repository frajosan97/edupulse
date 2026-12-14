<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use Illuminate\Http\Request;

final readonly class StudentFilters
{
    public function __construct(
        public string $search = '',
        public string $status = '',
        public string $trashed = '',
        public string $sort = 'created_at',
        public string $dir = 'desc',
        public int $perPage = 15,

        // ── GEO: optional geography filters
        public ?int $countyId = null,
        public ?int $constituencyId = null,
        public ?int $wardId = null,
        public ?int $locationId = null,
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
            trashed: (string) $request->input('trashed', ''),
            sort: $sort,
            dir: $request->input('dir') === 'asc' ? 'asc' : 'desc',
            perPage: max(1, min(100, (int) $request->input('per_page', 15))),

            // ── GEO: read as int when present, null otherwise
            countyId: self::nullableInt($request->input('county_id')),
            constituencyId: self::nullableInt($request->input('constituency_id')),
            wardId: self::nullableInt($request->input('ward_id')),
            locationId: self::nullableInt($request->input('location_id')),
        );
    }

    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'status' => $this->status,
            'trashed' => $this->trashed,
            'sort' => $this->sort,
            'dir' => $this->dir,
            'per_page' => $this->perPage,

            // ── GEO: only include non-null filters so URLs stay clean
            'county_id' => $this->countyId,
            'constituency_id' => $this->constituencyId,
            'ward_id' => $this->wardId,
            'location_id' => $this->locationId,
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

    private static function nullableInt(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }

        return (int) $value;
    }
}