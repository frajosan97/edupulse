<?php

namespace App\Services\Landlord;

use App\Models\Landlord\Tenant;
use Illuminate\Database\Connection;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Throwable;

class TenantDatabaseService
{
    /**
     * Get the landlord's central database connection.
     */
    protected function connection(): Connection
    {
        $connection = config('tenancy.database.central_connection')
            ?: config('database.default');

        return DB::connection($connection);
    }

    /**
     * Get all tenant databases and their statistics.
     */
    public function getAll(): Collection
    {
        return Tenant::query()
            ->orderByDesc('created_at')
            ->get()
            ->map(function ($tenant) {
                if (!$tenant instanceof Tenant) {
                    $tenant = Tenant::newFromBuilder((array) $tenant);
                }

                return $this->getDatabaseInfo($tenant);
            })
            ->values();
    }

    /**
     * Alias kept for callers that expect the plural name.
     *
     * @see getAll()
     */
    public function getAllDatabases(): Collection
    {
        return $this->getAll();
    }

    /**
     * Get information about a single tenant database.
     */
    public function getDatabaseInfo(Tenant $tenant): array
    {
        $result = [
            'id' => $tenant->getTenantKey(),
            'name' => $tenant->name,
            'database' => null,
            'institution_type' => $tenant->institution_type,
            'tenant_status' => $tenant->status,
            'exists' => false,
            'database_status' => 'unknown',
            'tables_count' => 0,
            'total_rows' => 0,
            'data_size_bytes' => 0,
            'index_size_bytes' => 0,
            'total_size_bytes' => 0,
            'data_size_mb' => 0,
            'index_size_mb' => 0,
            'total_size_mb' => 0,
            'tables' => [],
            'error' => null,
        ];

        try {
            $databaseName = $tenant->database()->getName();

            $result['database'] = $databaseName;

            if (!$databaseName) {
                throw new \RuntimeException(
                    'Tenant database name is not configured.'
                );
            }

            $connection = $this->connection();

            // Check whether the database exists.
            $database = $connection->selectOne(
                'SELECT SCHEMA_NAME
                 FROM information_schema.SCHEMATA
                 WHERE SCHEMA_NAME = ?',
                [$databaseName]
            );

            if (!$database) {
                $result['database_status'] = 'missing';

                return $result;
            }

            $result['exists'] = true;
            $result['database_status'] = 'available';

            // Retrieve database table statistics.
            $tables = $connection->select(
                'SELECT
                    TABLE_NAME AS name,
                    TABLE_ROWS AS rows_estimate,
                    DATA_LENGTH AS data_size_bytes,
                    INDEX_LENGTH AS index_size_bytes,
                    (COALESCE(DATA_LENGTH, 0) + COALESCE(INDEX_LENGTH, 0)) AS total_size_bytes
                 FROM information_schema.TABLES
                 WHERE TABLE_SCHEMA = ?
                   AND TABLE_TYPE = ?
                 ORDER BY total_size_bytes DESC',
                [$databaseName, 'BASE TABLE']
            );

            $result['tables'] = collect($tables)
                ->map(fn($table) => $this->formatTable($table))
                ->values()
                ->all();

            // Aggregate database statistics.
            $result['tables_count'] = count($result['tables']);

            $result['total_rows'] = collect($result['tables'])
                ->sum('rows');

            $result['data_size_bytes'] = collect($result['tables'])
                ->sum('data_size_bytes');

            $result['index_size_bytes'] = collect($result['tables'])
                ->sum('index_size_bytes');

            $result['total_size_bytes'] =
                $result['data_size_bytes'] +
                $result['index_size_bytes'];

            $result['data_size_mb'] = $this->toMegabytes(
                $result['data_size_bytes']
            );

            $result['index_size_mb'] = $this->toMegabytes(
                $result['index_size_bytes']
            );

            $result['total_size_mb'] = $this->toMegabytes(
                $result['total_size_bytes']
            );
        } catch (Throwable $e) {
            report($e);

            $result['database_status'] = 'error';
            $result['error'] = $e->getMessage();
        }

        return $result;
    }

    /**
     * Get individual tables for a tenant database.
     */
    public function getTables(Tenant $tenant): array
    {
        return $this->getDatabaseInfo($tenant)['tables'];
    }

    /**
     * Format individual table statistics.
     */
    protected function formatTable(object $table): array
    {
        $dataSizeBytes = (int) ($table->data_size_bytes ?? 0);
        $indexSizeBytes = (int) ($table->index_size_bytes ?? 0);
        $totalSizeBytes = (int) ($table->total_size_bytes ?? ($dataSizeBytes + $indexSizeBytes));

        return [
            'name' => $table->name,
            'rows' => (int) ($table->rows_estimate ?? 0),
            'data_size_bytes' => $dataSizeBytes,
            'index_size_bytes' => $indexSizeBytes,
            'total_size_bytes' => $totalSizeBytes,
            'data_size_mb' => $this->toMegabytes($dataSizeBytes),
            'index_size_mb' => $this->toMegabytes($indexSizeBytes),
            'total_size_mb' => $this->toMegabytes($totalSizeBytes),
        ];
    }

    /**
     * Convert bytes to megabytes.
     */
    protected function toMegabytes(int|float $bytes): float
    {
        return round($bytes / 1048576, 2);
    }
}