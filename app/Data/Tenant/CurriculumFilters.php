<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\Curriculum;
use Illuminate\Http\Request;

class CurriculumFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly ?int $gradingSystemId = null,
        public readonly ?bool $isActive = null,
        public readonly ?bool $isDefault = null,
        public readonly int $perPage = Curriculum::DEFAULT_PAGE_SIZE,
        public readonly string $sort = Curriculum::DEFAULT_SORT,
        public readonly string $dir = Curriculum::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(Request $request, array $allowedSorts = Curriculum::SORTS): self
    {
        $sort = (string) $request->query('sort', Curriculum::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = Curriculum::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', Curriculum::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, Curriculum::SORT_DIRECTIONS, true)) {
            $dir = Curriculum::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) Curriculum::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, Curriculum::PAGE_SIZES, true)) {
            $perPage = Curriculum::DEFAULT_PAGE_SIZE;
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            gradingSystemId: self::nullableInt($request->query('grading_system_id')),
            isActive: self::nullableBoolean($request->query('is_active')),
            isDefault: self::nullableBoolean($request->query('is_default')),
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
            'grading_system_id' => $this->gradingSystemId,
            'is_active' => $this->isActive,
            'is_default' => $this->isDefault,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}