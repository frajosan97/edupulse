<?php

namespace App\Exports;

use Illuminate\Database\Query\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use InvalidArgumentException;
use Maatwebsite\Excel\Concerns\FromQuery;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithTitle;

class TenantDatabaseTableExport implements FromQuery, WithHeadings, WithTitle
{
    protected array $columns;

    public function __construct(
        protected string $table,
        protected string $sheetTitle
    ) {
        if ($this->table === '') {
            throw new InvalidArgumentException('Table name cannot be empty.');
        }

        $this->columns = Schema::connection('tenant')
            ->getColumnListing($this->table);

        if (empty($this->columns)) {
            throw new InvalidArgumentException(
                "No columns found for table: {$this->table}"
            );
        }
    }

    public function query(): Builder
    {
        $query = DB::connection('tenant')
            ->table($this->table)
            ->select($this->columns);

        // Use the primary key when available for stable chunking.
        $primaryKey = DB::connection('tenant')
            ->getSchemaBuilder()
            ->getColumnListing($this->table);

        $primary = collect($primaryKey)->first(
            fn($column) => strtolower($column) === 'id'
        );

        if ($primary) {
            $query->orderBy($primary);
        } else {
            // Fallback for tables without an "id" column.
            $query->orderBy($this->columns[0]);
        }

        return $query;
    }

    public function headings(): array
    {
        return $this->columns;
    }

    public function title(): string
    {
        return $this->sheetTitle;
    }
}
