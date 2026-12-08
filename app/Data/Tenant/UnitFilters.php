<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\Unit;
use Illuminate\Http\Request;

class UnitFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly ?int $programmeId = null,
        public readonly ?int $courseId = null,
        public readonly ?bool $isActive = null,
        public readonly string $trashed = '',
        public readonly int $perPage = Unit::DEFAULT_PAGE_SIZE,
        public readonly string $sort = Unit::DEFAULT_SORT,
        public readonly string $dir = Unit::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = Unit::SORTS,
    ): self {
        $sort = (string) $request->query('sort', Unit::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = Unit::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', Unit::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, Unit::SORT_DIRECTIONS, true)) {
            $dir = Unit::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) Unit::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, Unit::PAGE_SIZES, true)) {
            $perPage = Unit::DEFAULT_PAGE_SIZE;
        }

        $trashed = (string) $request->query('trashed', '');
        if (!in_array($trashed, ['only', 'with'], true)) {
            $trashed = '';
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            programmeId: self::nullableInt($request->query('programme_id')),
            courseId: self::nullableInt($request->query('course_id')),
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
            'programme_id' => $this->programmeId,
            'course_id' => $this->courseId,
            'is_active' => $this->isActive,
            'trashed' => $this->trashed,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}