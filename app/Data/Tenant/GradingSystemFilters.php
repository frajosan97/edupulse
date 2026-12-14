<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\GradingSystem;
use Illuminate\Http\Request;

class GradingSystemFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly string $type = '',
        public readonly ?bool $isActive = null,
        public readonly ?bool $isDefault = null,
        public readonly string $trashed = '',
        public readonly int $perPage = GradingSystem::DEFAULT_PAGE_SIZE,
        public readonly string $sort = GradingSystem::DEFAULT_SORT,
        public readonly string $dir = GradingSystem::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = GradingSystem::SORTS,
    ): self {
        $sort = (string) $request->query('sort', GradingSystem::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = GradingSystem::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', GradingSystem::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, GradingSystem::SORT_DIRECTIONS, true)) {
            $dir = GradingSystem::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) GradingSystem::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, GradingSystem::PAGE_SIZES, true)) {
            $perPage = GradingSystem::DEFAULT_PAGE_SIZE;
        }

        $type = (string) $request->query('type', '');
        if ($type !== '' && !in_array($type, GradingSystem::TYPES, true)) {
            $type = '';
        }

        $trashed = (string) $request->query('trashed', '');
        if (!in_array($trashed, ['only', 'with'], true)) {
            $trashed = '';
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            type: $type,
            isActive: self::nullableBoolean($request->query('is_active')),
            isDefault: self::nullableBoolean($request->query('is_default')),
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
            'type' => $this->type,
            'is_active' => $this->isActive,
            'is_default' => $this->isDefault,
            'trashed' => $this->trashed,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}