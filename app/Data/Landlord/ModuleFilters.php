<?php

declare(strict_types=1);

namespace App\Data\Landlord;

use App\Models\Landlord\Module;
use Illuminate\Http\Request;

class ModuleFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly string $status = '',
        public readonly bool $featured = false,
        public readonly int $perPage = Module::DEFAULT_PAGE_SIZE,
        public readonly string $sort = Module::DEFAULT_SORT,
        public readonly string $dir = Module::DEFAULT_SORT_DIRECTION,
    ) {
    }

    /**
     * @param array<int, string> $allowedSorts
     */
    public static function fromRequest(
        Request $request,
        array $allowedSorts
    ): self {
        $sort = (string) $request->query('sort', Module::DEFAULT_SORT);

        if (!in_array($sort, $allowedSorts, true)) {
            $sort = Module::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query(
            'dir',
            Module::DEFAULT_SORT_DIRECTION
        ));

        if (!in_array($dir, Module::SORT_DIRECTIONS, true)) {
            $dir = Module::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query(
            'per_page',
            (string) Module::DEFAULT_PAGE_SIZE
        );

        if (!in_array($perPage, Module::PAGE_SIZES, true)) {
            $perPage = Module::DEFAULT_PAGE_SIZE;
        }

        $status = (string) $request->query('status', '');

        if (!in_array($status, ['active', 'inactive'], true)) {
            $status = '';
        }

        $featured = filter_var(
            $request->query('featured', 'false'),
            FILTER_VALIDATE_BOOLEAN
        );

        return new self(
            search: trim((string) $request->query('search', '')),
            status: $status,
            featured: $featured,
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
            'featured' => $this->featured,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}