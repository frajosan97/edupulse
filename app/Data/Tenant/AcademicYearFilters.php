<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\AcademicYear;
use Illuminate\Http\Request;

class AcademicYearFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly string $status = '',
        public readonly ?bool $isCurrent = null,
        public readonly string $trashed = '',
        public readonly int $perPage = AcademicYear::DEFAULT_PAGE_SIZE,
        public readonly string $sort = AcademicYear::DEFAULT_SORT,
        public readonly string $dir = AcademicYear::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = AcademicYear::SORTS,
    ): self {
        $sort = (string) $request->query(
            'sort',
            AcademicYear::DEFAULT_SORT
        );

        if (!in_array($sort, $allowedSorts, true)) {
            $sort = AcademicYear::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query(
            'dir',
            AcademicYear::DEFAULT_SORT_DIRECTION
        ));

        if (!in_array($dir, AcademicYear::SORT_DIRECTIONS, true)) {
            $dir = AcademicYear::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query(
            'per_page',
            (string) AcademicYear::DEFAULT_PAGE_SIZE
        );

        if (!in_array($perPage, AcademicYear::PAGE_SIZES, true)) {
            $perPage = AcademicYear::DEFAULT_PAGE_SIZE;
        }

        $status = (string) $request->query('status', '');

        if (
            $status !== ''
            && !in_array($status, AcademicYear::STATUSES, true)
        ) {
            $status = '';
        }

        $trashed = (string) $request->query('trashed', '');

        if (!in_array($trashed, ['only', 'with'], true)) {
            $trashed = '';
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            status: $status,
            isCurrent: self::nullableBoolean(
                $request->query('is_current')
            ),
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

        return filter_var(
            $value,
            FILTER_VALIDATE_BOOLEAN,
            FILTER_NULL_ON_FAILURE
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'status' => $this->status,
            'is_current' => $this->isCurrent,
            'trashed' => $this->trashed,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}