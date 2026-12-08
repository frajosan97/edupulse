<?php

namespace App\Services\Landlord;

use App\Data\Landlord\DatabaseFilters;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

class TenantDatabaseQueryService
{
    public function __construct(
        protected TenantDatabaseService $databaseService,
    ) {
    }

    public function paginate(DatabaseFilters $filters): LengthAwarePaginator
    {
        $databases = $this->databaseService->getAllDatabases();

        $databases = $this->applySearch($databases, $filters);
        $databases = $this->applySort($databases, $filters);

        return $this->paginateCollection($databases, $filters);
    }

    protected function applySearch(Collection $databases, DatabaseFilters $filters): Collection
    {
        if ($filters->search === '') {
            return $databases;
        }

        $search = mb_strtolower($filters->search);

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

    protected function applySort(Collection $databases, DatabaseFilters $filters): Collection
    {
        $sort = $filters->sort;

        if ($filters->isNumericSort()) {
            return $databases
                ->sortBy(
                    fn($database) => (float) (data_get($database, $sort) ?? 0),
                    SORT_NUMERIC,
                    $filters->dir === 'desc'
                )
                ->values();
        }

        return $databases
            ->sortBy(
                fn($database) => (string) (data_get($database, $sort) ?? ''),
                SORT_NATURAL | SORT_FLAG_CASE,
                $filters->dir === 'desc'
            )
            ->values();
    }

    protected function paginateCollection(
        Collection $databases,
        DatabaseFilters $filters
    ): LengthAwarePaginator {
        $page = LengthAwarePaginator::resolveCurrentPage();

        return new LengthAwarePaginator(
            $databases->forPage($page, $filters->perPage)->values(),
            $databases->count(),
            $filters->perPage,
            $page,
            [
                'path' => LengthAwarePaginator::resolveCurrentPath(),
                'query' => request()->query(),
            ]
        );
    }
}