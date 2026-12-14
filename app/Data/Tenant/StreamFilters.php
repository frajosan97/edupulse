<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\Stream;
use Illuminate\Http\Request;

class StreamFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly ?bool $isActive = null,
        public readonly int $perPage = Stream::DEFAULT_PAGE_SIZE,
        public readonly string $sort = Stream::DEFAULT_SORT,
        public readonly string $dir = Stream::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = Stream::SORTS,
    ): self {
        $sort = (string) $request->query('sort', Stream::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = Stream::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', Stream::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, Stream::SORT_DIRECTIONS, true)) {
            $dir = Stream::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) Stream::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, Stream::PAGE_SIZES, true)) {
            $perPage = Stream::DEFAULT_PAGE_SIZE;
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            isActive: self::nullableBoolean($request->query('is_active')),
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
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}