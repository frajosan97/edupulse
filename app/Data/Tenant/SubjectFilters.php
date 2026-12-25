<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\Subject;
use Illuminate\Http\Request;

class SubjectFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly ?int $departmentId = null,
        public readonly ?int $curriculumId = null,
        public readonly ?int $pathwayId = null,
        public readonly ?int $gradingSystemId = null,
        public readonly string $type = '',
        public readonly ?bool $isActive = null,
        public readonly string $trashed = '',
        public readonly int $perPage = Subject::DEFAULT_PAGE_SIZE,
        public readonly string $sort = Subject::DEFAULT_SORT,
        public readonly string $dir = Subject::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(Request $request, array $allowedSorts = Subject::SORTS): self
    {
        $sort = (string) $request->query('sort', Subject::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = Subject::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', Subject::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, Subject::SORT_DIRECTIONS, true)) {
            $dir = Subject::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) Subject::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, Subject::PAGE_SIZES, true)) {
            $perPage = Subject::DEFAULT_PAGE_SIZE;
        }

        $type = (string) $request->query('type', '');
        if ($type !== '' && !in_array($type, Subject::TYPES, true)) {
            $type = '';
        }

        $trashed = (string) $request->query('trashed', '');
        if (!in_array($trashed, ['only', 'with'], true)) {
            $trashed = '';
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            departmentId: self::nullableInt($request->query('department_id')),
            curriculumId: self::nullableInt($request->query('curriculum_id')),
            pathwayId: self::nullableInt($request->query('pathway_id')),
            gradingSystemId: self::nullableInt($request->query('grading_system_id')),
            type: $type,
            isActive: self::nullableBoolean($request->query('is_active')),
            trashed: $trashed,
            perPage: $perPage,
            sort: $sort,
            dir: $dir,
        );
    }

    private static function nullableInt(mixed $value): ?int
    {
        return is_numeric($value) && (int) $value > 0 ? (int) $value : null;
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
            'department_id' => $this->departmentId,
            'curriculum_id' => $this->curriculumId,
            'pathway_id' => $this->pathwayId,
            'grading_system_id' => $this->gradingSystemId,
            'type' => $this->type,
            'is_active' => $this->isActive,
            'trashed' => $this->trashed,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}