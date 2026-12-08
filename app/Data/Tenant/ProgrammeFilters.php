<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\Programme;
use Illuminate\Http\Request;

class ProgrammeFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly ?int $departmentId = null,
        public readonly string $awardType = '',
        public readonly ?bool $isActive = null,
        public readonly string $trashed = '',
        public readonly int $perPage = Programme::DEFAULT_PAGE_SIZE,
        public readonly string $sort = Programme::DEFAULT_SORT,
        public readonly string $dir = Programme::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = Programme::SORTS,
    ): self {
        $sort = (string) $request->query('sort', Programme::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = Programme::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', Programme::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, Programme::SORT_DIRECTIONS, true)) {
            $dir = Programme::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) Programme::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, Programme::PAGE_SIZES, true)) {
            $perPage = Programme::DEFAULT_PAGE_SIZE;
        }

        $trashed = (string) $request->query('trashed', '');
        if (!in_array($trashed, ['only', 'with'], true)) {
            $trashed = '';
        }

        $awardType = (string) $request->query('award_type', '');
        if (!in_array($awardType, Programme::AWARD_TYPES, true)) {
            $awardType = '';
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            departmentId: self::nullableInt($request->query('department_id')),
            awardType: $awardType,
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
            'department_id' => $this->departmentId,
            'award_type' => $this->awardType,
            'is_active' => $this->isActive,
            'trashed' => $this->trashed,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}