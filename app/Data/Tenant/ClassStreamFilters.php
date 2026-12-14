<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\ClassStream;
use Illuminate\Http\Request;

class ClassStreamFilters
{
    public function __construct(
        public readonly ?int $classId = null,
        public readonly ?int $streamId = null,
        public readonly ?bool $isActive = null,
        public readonly int $perPage = ClassStream::DEFAULT_PAGE_SIZE,
        public readonly string $sort = ClassStream::DEFAULT_SORT,
        public readonly string $dir = ClassStream::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = ClassStream::SORTS,
    ): self {
        $sort = (string) $request->query('sort', ClassStream::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = ClassStream::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', ClassStream::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, ClassStream::SORT_DIRECTIONS, true)) {
            $dir = ClassStream::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) ClassStream::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, ClassStream::PAGE_SIZES, true)) {
            $perPage = ClassStream::DEFAULT_PAGE_SIZE;
        }

        return new self(
            classId: self::nullableInt($request->query('class_id')),
            streamId: self::nullableInt($request->query('stream_id')),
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
            'class_id' => $this->classId,
            'stream_id' => $this->streamId,
            'is_active' => $this->isActive,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}