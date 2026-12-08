<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\Department;
use Illuminate\Http\Request;

class DepartmentFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly ?int $facultyId = null,
        public readonly ?int $schoolId = null,
        public readonly ?bool $isActive = null,
        public readonly string $trashed = '',
        public readonly int $perPage = Department::DEFAULT_PAGE_SIZE,
        public readonly string $sort = Department::DEFAULT_SORT,
        public readonly string $dir = Department::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = Department::SORTS,
    ): self {
        $sort = (string) $request->query('sort', Department::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = Department::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', Department::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, Department::SORT_DIRECTIONS, true)) {
            $dir = Department::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) Department::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, Department::PAGE_SIZES, true)) {
            $perPage = Department::DEFAULT_PAGE_SIZE;
        }

        $trashed = (string) $request->query('trashed', '');
        if (!in_array($trashed, ['only', 'with'], true)) {
            $trashed = '';
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            facultyId: self::nullableInt($request->query('faculty_id')),
            schoolId: self::nullableInt($request->query('school_id')),
            isActive: self::nullableBoolean($request->query('is_active')),
            trashed: $trashed,
            perPage: $perPage,
            sort: $sort,
            dir: $dir,
        );
    }

    private static function nullableBoolean(mixed $value): ?bool
    {
        if ($value === null || $value === '')
            return null;
        return filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    }

    private static function nullableInt(mixed $value): ?int
    {
        if ($value === null || $value === '')
            return null;
        $int = (int) $value;
        return $int > 0 ? $int : null;
    }

    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'faculty_id' => $this->facultyId,
            'school_id' => $this->schoolId,
            'is_active' => $this->isActive,
            'trashed' => $this->trashed,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}