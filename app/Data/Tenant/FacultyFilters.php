<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\Faculty;
use Illuminate\Http\Request;

class FacultyFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly ?bool $isActive = null,
        public readonly string $trashed = '',
        public readonly int $perPage = Faculty::DEFAULT_PAGE_SIZE,
        public readonly string $sort = Faculty::DEFAULT_SORT,
        public readonly string $dir = Faculty::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = Faculty::SORTS,
    ): self {
        $sort = (string) $request->query('sort', Faculty::DEFAULT_SORT);

        if (!in_array($sort, $allowedSorts, true)) {
            $sort = Faculty::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query(
            'dir',
            Faculty::DEFAULT_SORT_DIRECTION
        ));

        if (!in_array($dir, Faculty::SORT_DIRECTIONS, true)) {
            $dir = Faculty::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query(
            'per_page',
            (string) Faculty::DEFAULT_PAGE_SIZE
        );

        if (!in_array($perPage, Faculty::PAGE_SIZES, true)) {
            $perPage = Faculty::DEFAULT_PAGE_SIZE;
        }

        $trashed = (string) $request->query('trashed', '');

        if (!in_array($trashed, ['only', 'with'], true)) {
            $trashed = '';
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            isActive: self::nullableBoolean($request->query('is_active')),
            trashed: $trashed,
            perPage: $perPage,
            sort: $sort,
            dir: $dir,
        );
    }

    private static function nullableBoolean(mixed $value): ?bool
    {
        if ($value === null || $value === '') {
            return null;
        }

        return filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'is_active' => $this->isActive,
            'trashed' => $this->trashed,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}