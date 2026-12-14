<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\User;
use Illuminate\Http\Request;

class StaffFilters
{
    public const SORTS = [
        'name',
        'email',
        'status',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const PAGE_SIZES = [10, 15, 25, 50, 100];

    public const DEFAULT_SORT = 'created_at';

    public const DEFAULT_SORT_DIRECTION = 'desc';

    public const DEFAULT_PAGE_SIZE = 15;

    public function __construct(
        public readonly string $search = '',
        public readonly string $status = '',
        public readonly string $role = '',
        public readonly string $trashed = '',
        public readonly int $perPage = self::DEFAULT_PAGE_SIZE,
        public readonly string $sort = self::DEFAULT_SORT,
        public readonly string $dir = self::DEFAULT_SORT_DIRECTION,

        // ── GEO: optional geography filters
        public readonly ?int $countyId = null,
        public readonly ?int $constituencyId = null,
        public readonly ?int $wardId = null,
        public readonly ?int $locationId = null,
    ) {
    }

    /**
     * @param  array<int, string>  $allowedSorts
     */
    public static function fromRequest(
        Request $request,
        array $allowedSorts = self::SORTS,
    ): self {
        $sort = (string) $request->query('sort', self::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = self::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', self::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, self::SORT_DIRECTIONS, true)) {
            $dir = self::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) self::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, self::PAGE_SIZES, true)) {
            $perPage = self::DEFAULT_PAGE_SIZE;
        }

        $status = (string) $request->query('status', '');
        if (
            $status !== '' && !in_array($status, [
                User::STATUS_PENDING,
                User::STATUS_ACTIVE,
                User::STATUS_INACTIVE,
                User::STATUS_SUSPENDED,
            ], true)
        ) {
            $status = '';
        }

        $role = (string) $request->query('role', '');
        if ($role !== '' && !in_array($role, User::STAFF_ROLES, true)) {
            $role = '';
        }

        $trashed = (string) $request->query('trashed', '');
        if (!in_array($trashed, ['only', 'with'], true)) {
            $trashed = '';
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            status: $status,
            role: $role,
            trashed: $trashed,
            perPage: $perPage,
            sort: $sort,
            dir: $dir,

            // ── GEO: read as int when present, null otherwise
            countyId: self::nullableInt($request->query('county_id')),
            constituencyId: self::nullableInt($request->query('constituency_id')),
            wardId: self::nullableInt($request->query('ward_id')),
            locationId: self::nullableInt($request->query('location_id')),
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'status' => $this->status,
            'role' => $this->role,
            'trashed' => $this->trashed,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,

            // ── GEO: only emit non-null so query strings stay clean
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