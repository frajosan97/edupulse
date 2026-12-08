<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\School;
use Illuminate\Http\Request;

class SchoolFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly ?int $facultyId = null,
        public readonly ?bool $isActive = null,
        public readonly string $trashed = '',
        public readonly int $perPage = School::DEFAULT_PAGE_SIZE,
        public readonly string $sort = School::DEFAULT_SORT,
        public readonly string $dir = School::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = School::SORTS,
    ): self {
        $sort = (string) $request->query('sort', School::DEFAULT_SORT);

        if (!in_array($sort, $allowedSorts, true)) {
            $sort = School::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query(
            'dir',
            School::DEFAULT_SORT_DIRECTION
        ));

        if (!in_array($dir, School::SORT_DIRECTIONS, true)) {
            $dir = School::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query(
            'per_page',
            (string) School::DEFAULT_PAGE_SIZE
        );

        if (!in_array($perPage, School::PAGE_SIZES, true)) {
            $perPage = School::DEFAULT_PAGE_SIZE;
        }

        $trashed = (string) $request->query('trashed', '');

        if (!in_array($trashed, ['only', 'with'], true)) {
            $trashed = '';
        }

        $facultyId = $request->query('faculty_id');

        return new self(
            search: trim((string) $request->query('search', '')),
            facultyId: ($facultyId !== null && $facultyId !== '')
            ? (int) $facultyId
            : null,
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
            'faculty_id' => $this->facultyId,
            'is_active' => $this->isActive,
            'trashed' => $this->trashed,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}