<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\Pathway;
use Illuminate\Http\Request;

class PathwayFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly ?int $curriculumId = null,
        public readonly ?bool $isActive = null,
        public readonly int $perPage = Pathway::DEFAULT_PAGE_SIZE,
        public readonly string $sort = Pathway::DEFAULT_SORT,
        public readonly string $dir = Pathway::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(Request $request, array $allowedSorts = Pathway::SORTS): self
    {
        $sort = (string) $request->query('sort', Pathway::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = Pathway::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', Pathway::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, Pathway::SORT_DIRECTIONS, true)) {
            $dir = Pathway::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) Pathway::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, Pathway::PAGE_SIZES, true)) {
            $perPage = Pathway::DEFAULT_PAGE_SIZE;
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            curriculumId: self::nullableInt($request->query('curriculum_id')),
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
            'is_active' => $this->isActive,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}