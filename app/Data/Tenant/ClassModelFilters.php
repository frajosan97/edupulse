<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\ClassModel;
use Illuminate\Http\Request;

class ClassModelFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly ?int $curriculumId = null,
        public readonly ?int $gradingSystemId = null,
        public readonly ?bool $isActive = null,
        public readonly int $perPage = ClassModel::DEFAULT_PAGE_SIZE,
        public readonly string $sort = ClassModel::DEFAULT_SORT,
        public readonly string $dir = ClassModel::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = ClassModel::SORTS,
    ): self {
        $sort = (string) $request->query('sort', ClassModel::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = ClassModel::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', ClassModel::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, ClassModel::SORT_DIRECTIONS, true)) {
            $dir = ClassModel::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) ClassModel::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, ClassModel::PAGE_SIZES, true)) {
            $perPage = ClassModel::DEFAULT_PAGE_SIZE;
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            curriculumId: self::nullableInt($request->query('curriculum_id')),
            gradingSystemId: self::nullableInt($request->query('grading_system_id')),
            isActive: self::nullableBoolean($request->query('is_active')),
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
            'curriculum_id' => $this->curriculumId,
            'grading_system_id' => $this->gradingSystemId,
            'is_active' => $this->isActive,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}