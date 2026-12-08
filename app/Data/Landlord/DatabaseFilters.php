<?php

namespace App\Data\Landlord;

use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

class DatabaseFilters
{
    private const SORTABLE_COLUMNS = [
        'name',
        'database',
        'institution_type',
        'tenant_status',
        'database_status',
        'tables_count',
        'total_rows',
        'total_size_bytes',
    ];

    private const NUMERIC_COLUMNS = [
        'tables_count',
        'total_rows',
        'total_size_bytes',
    ];

    private const PER_PAGE_OPTIONS = [10, 25, 50, 100];

    public function __construct(
        public readonly string $search = '',
        public readonly string $sort = 'name',
        public readonly string $dir = 'asc',
        public readonly int $perPage = 10,
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        return self::fromArray($request->only([
            'search',
            'sort',
            'dir',
            'per_page',
        ]));
    }

    public static function fromArray(array $filters): self
    {
        $sort = $filters['sort'] ?? 'name';
        $perPage = (int) ($filters['per_page'] ?? 10);

        return new self(
            search: trim((string) ($filters['search'] ?? '')),
            sort: in_array($sort, self::SORTABLE_COLUMNS, true) ? $sort : 'name',
            dir: ($filters['dir'] ?? 'asc') === 'desc' ? 'desc' : 'asc',
            perPage: in_array($perPage, self::PER_PAGE_OPTIONS, true) ? $perPage : 10,
        );
    }

    public function isNumericSort(): bool
    {
        return in_array($this->sort, self::NUMERIC_COLUMNS, true);
    }

    /**
     * Apply search + sort + pagination to a collection of tenant database records.
     */
    public function apply(Collection $databases): LengthAwarePaginator
    {
        $databases = $this->applySearch($databases);
        $databases = $this->applySort($databases);

        return $this->paginate($databases);
    }

    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'sort' => $this->sort,
            'dir' => $this->dir,
            'per_page' => $this->perPage,
        ];
    }

    private function applySearch(Collection $databases): Collection
    {
        if ($this->search === '') {
            return $databases;
        }

        $search = mb_strtolower($this->search);

        return $databases->filter(function ($database) use ($search) {
            foreach ([
                'name',
                'database',
                'institution_type',
                'tenant_status',
                'database_status',
            ] as $column) {
                $value = data_get($database, $column);

                if (
                    $value !== null
                    && str_contains(mb_strtolower((string) $value), $search)
                ) {
                    return true;
                }
            }

            return false;
        })->values();
    }

    private function applySort(Collection $databases): Collection
    {
        $sort = $this->sort;
        $desc = $this->dir === 'desc';

        if ($this->isNumericSort()) {
            return $databases
                ->sortBy(
                    fn($database) => (float) (data_get($database, $sort) ?? 0),
                    SORT_NUMERIC,
                    $desc
                )
                ->values();
        }

        return $databases
            ->sortBy(
                fn($database) => (string) (data_get($database, $sort) ?? ''),
                SORT_NATURAL | SORT_FLAG_CASE,
                $desc
            )
            ->values();
    }

    private function paginate(Collection $databases): LengthAwarePaginator
    {
        $page = LengthAwarePaginator::resolveCurrentPage();

        return new LengthAwarePaginator(
            $databases->forPage($page, $this->perPage)->values(),
            $databases->count(),
            $this->perPage,
            $page,
            [
                'path' => LengthAwarePaginator::resolveCurrentPath(),
                'query' => request()->query(),
            ]
        );
    }
}