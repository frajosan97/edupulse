<?php

declare(strict_types=1);

namespace App\Data\Landlord;

use App\Models\Landlord\Tenant;
use Illuminate\Http\Request;

class TenantFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly string $status = '',
        public readonly string $institutionType = '',
        public readonly int $perPage = Tenant::DEFAULT_PAGE_SIZE,
        public readonly string $sort = Tenant::DEFAULT_SORT,
        public readonly string $dir = Tenant::DEFAULT_SORT_DIRECTION,
    ) {
    }

    /**
     * @param array<int, string> $allowedSorts
     */
    public static function fromRequest(
        Request $request,
        array $allowedSorts
    ): self {
        $sort = (string) $request->query(
            'sort',
            Tenant::DEFAULT_SORT
        );

        if (!in_array($sort, $allowedSorts, true)) {
            $sort = Tenant::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query(
            'dir',
            Tenant::DEFAULT_SORT_DIRECTION
        ));

        if (!in_array($dir, Tenant::SORT_DIRECTIONS, true)) {
            $dir = Tenant::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query(
            'per_page',
            (string) Tenant::DEFAULT_PAGE_SIZE
        );

        if (!in_array($perPage, Tenant::PAGE_SIZES, true)) {
            $perPage = Tenant::DEFAULT_PAGE_SIZE;
        }

        return new self(
            search: (string) $request->query('search', ''),
            status: (string) $request->query('status', ''),
            institutionType: (string) $request->query('institution_type', ''),
            perPage: $perPage,
            sort: $sort,
            dir: $dir,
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
            'institution_type' => $this->institutionType,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}