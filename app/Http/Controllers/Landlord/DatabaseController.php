<?php

declare(strict_types=1);

namespace App\Http\Controllers\Landlord;

use App\Data\Landlord\DatabaseFilters;
use App\Exports\TenantDatabaseExport;
use App\Http\Controllers\Controller;
use App\Models\Landlord\Tenant;
use App\Services\Landlord\TenantDatabaseService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Excel as ExcelWriter;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class DatabaseController extends Controller
{
    public function __construct(
        protected TenantDatabaseService $databaseService,
    ) {
    }

    /*
    |-----------------------------------------------------------------------
    | Views
    |-----------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = DatabaseFilters::fromRequest($request);

        $databases = $filters->apply(
            $this->databaseService->getAll()
        );

        return Inertia::render('landlord/database/index', [
            'databases' => $databases,
            'filters' => $filters->toArray(),
        ]);
    }

    public function show(Tenant $tenant): Response
    {
        $database = $this->databaseService->getDatabaseInfo($tenant);

        return Inertia::render('landlord/database/show', [
            'database' => $database,
        ]);
    }

    /*
    |-----------------------------------------------------------------------
    | Migrations
    |-----------------------------------------------------------------------
    */

    public function migrate(Tenant $tenant): RedirectResponse
    {
        $database = $this->databaseService->getDatabaseInfo($tenant);

        if (!$this->databaseIsAvailable($database)) {
            return back()->with(
                'error',
                'Cannot migrate because the tenant database is unavailable.'
            );
        }

        $tenant->loadResourceRelations();

        $steps = $tenant->migrationStepPaths();

        foreach ($steps as $label => $path) {
            if (
                $tenant->isMandatoryMigrationStep($label)
                && !is_dir(base_path($path))
            ) {
                return back()->with(
                    'error',
                    "Migration path for [{$label}] does not exist: {$path}"
                );
            }
        }

        return $this->runInTenantContext(
            $tenant,
            function () use ($steps): RedirectResponse {
                $outputs = [];

                foreach ($steps as $label => $path) {
                    if (!is_dir(base_path($path))) {
                        $outputs[] = "[{$label}] skipped (path missing)";
                        continue;
                    }

                    $exitCode = Artisan::call('migrate', [
                        '--path' => $path,
                        '--force' => true,
                    ]);

                    $output = trim(Artisan::output());
                    $outputs[] = "[{$label}] exit={$exitCode}"
                        . ($output !== '' ? "\n{$output}" : '');

                    if ($exitCode !== 0) {
                        return back()->with(
                            'error',
                            "Migration failed at step [{$label}]:\n"
                            . ($output ?: 'No output.')
                        );
                    }
                }

                return back()->with(
                    'success',
                    "Tenant migrations completed successfully.\n\n"
                    . implode("\n\n", $outputs)
                );
            },
            'Migration failed: '
        );
    }

    /*
    |-----------------------------------------------------------------------
    | Seeding
    |-----------------------------------------------------------------------
    */

    public function seed(Tenant $tenant): RedirectResponse
    {
        $database = $this->databaseService->getDatabaseInfo($tenant);

        if (!$this->databaseIsAvailable($database)) {
            return back()->with(
                'error',
                'Cannot seed because the tenant database is unavailable.'
            );
        }

        $level = $tenant->institutionLevel();

        if ($level === null) {
            return back()->with(
                'error',
                "Cannot seed: tenant [{$tenant->getTenantKey()}] has no valid "
                . 'institution_level. Set it to one of: '
                . implode(', ', \App\Models\User::INSTITUTION_LEVELS)
                . '.'
            );
        }

        return $this->runInTenantContext(
            $tenant,
            function () use ($level): RedirectResponse {
                $exitCode = Artisan::call('db:seed', [
                    '--class' => \Database\Seeders\TenantDatabaseSeeder::class,
                    '--force' => true,
                ]);

                $output = trim(Artisan::output());

                if ($exitCode !== 0) {
                    return back()->with(
                        'error',
                        $output ?: 'Tenant database seeding failed.'
                    );
                }

                return back()->with(
                    'success',
                    ($output ?: 'Tenant database seeded successfully.')
                    . "\n\nInstitution level applied: {$level}"
                );
            },
            'Seeding failed: '
        );
    }

    /*
    |-----------------------------------------------------------------------
    | Exports
    |-----------------------------------------------------------------------
    */

    public function exportExcel(Tenant $tenant): RedirectResponse|StreamedResponse
    {
        $database = $this->databaseService->getDatabaseInfo($tenant);

        if (!$this->databaseIsAvailable($database)) {
            return back()->with(
                'error',
                'The tenant database is unavailable. Cannot export database.'
            );
        }

        return $this->runInTenantContext(
            $tenant,
            function () use ($database, $tenant): StreamedResponse {
                $connection = DB::connection('tenant');
                $connection->getPdo();

                $activeDatabase = $connection->getDatabaseName();

                if ($activeDatabase !== $database['database']) {
                    throw new \RuntimeException(
                        'Tenant database connection mismatch. Expected: '
                        . $database['database']
                        . ', connected to: '
                        . $activeDatabase
                    );
                }

                $content = Excel::raw(
                    new TenantDatabaseExport(),
                    ExcelWriter::XLSX
                );

                $tenantKey = $this->sanitizeTenantKey($tenant);

                return response()->streamDownload(
                    fn() => print ($content),
                    "tenant-database-{$tenantKey}.xlsx",
                    [
                        'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    ]
                );
            },
            'Excel export failed: '
        );
    }

    public function exportSql(Tenant $tenant): RedirectResponse|StreamedResponse
    {
        $database = $this->databaseService->getDatabaseInfo($tenant);

        if (!$this->databaseIsAvailable($database)) {
            return back()->with(
                'error',
                'Cannot export because the tenant database is unavailable.'
            );
        }

        return $this->runInTenantContext(
            $tenant,
            function () use ($database, $tenant): StreamedResponse {
                $sql = $this->buildSqlDump($database['database']);

                $tenantKey = $this->sanitizeTenantKey($tenant);

                return response()->streamDownload(
                    fn() => print ($sql),
                    "tenant-database-{$tenantKey}.sql",
                    ['Content-Type' => 'application/sql']
                );
            },
            'SQL export failed: '
        );
    }

    /*
    |-----------------------------------------------------------------------
    | Tenancy Context
    |-----------------------------------------------------------------------
    */

    /**
     * @template T
     * @param  callable():T  $callback
     * @return T|RedirectResponse
     */
    protected function runInTenantContext(
        Tenant $tenant,
        callable $callback,
        string $errorPrefix = '',
    ): mixed {
        $initialized = false;
        $previousTenant = tenancy()->tenant;

        try {
            tenancy()->initialize($tenant);
            $initialized = true;

            return $callback();
        } catch (Throwable $e) {
            report($e);

            return back()->with(
                'error',
                $errorPrefix . $e->getMessage()
            );
        } finally {
            if ($initialized) {
                if ($previousTenant !== null) {
                    tenancy()->initialize($previousTenant);
                } else {
                    tenancy()->end();
                }
            }
        }
    }

    /*
    |-----------------------------------------------------------------------
    | Helpers
    |-----------------------------------------------------------------------
    */

    protected function databaseIsAvailable(array $database): bool
    {
        return ($database['exists'] ?? false)
            && ($database['database_status'] ?? null) === 'available';
    }

    protected function sanitizeTenantKey(Tenant $tenant): string
    {
        return preg_replace(
            '/[^A-Za-z0-9_-]/',
            '_',
            (string) $tenant->getTenantKey()
        );
    }

    /*
    |-----------------------------------------------------------------------
    | SQL Dump
    |-----------------------------------------------------------------------
    */

    protected function buildSqlDump(string $databaseName): string
    {
        $connection = DB::connection('tenant');
        $pdo = $connection->getPdo();
        $grammar = $connection->getQueryGrammar();
        $schema = $connection->getSchemaBuilder();

        $tables = $connection->select(
            'SELECT TABLE_NAME
             FROM information_schema.TABLES
             WHERE TABLE_SCHEMA = ?
               AND TABLE_TYPE = ?
             ORDER BY TABLE_NAME',
            [$databaseName, 'BASE TABLE']
        );

        $sql = [
            '-- Tenant database SQL export',
            '-- Database: ' . $databaseName,
            '-- Generated: ' . now()->toDateTimeString(),
            '',
            'SET FOREIGN_KEY_CHECKS=0;',
            '',
        ];

        foreach ($tables as $table) {
            $tableName = $table->TABLE_NAME;
            $quotedTable = $grammar->wrapTable($tableName);

            $createResult = $connection->select(
                "SHOW CREATE TABLE {$quotedTable}"
            );

            if (empty($createResult)) {
                continue;
            }

            $createSql = $createResult[0]->{'Create Table'};

            $sql[] = '-- ----------------------------------------';
            $sql[] = '-- Table: ' . $tableName;
            $sql[] = '-- ----------------------------------------';
            $sql[] = "DROP TABLE IF EXISTS {$quotedTable};";
            $sql[] = $createSql . ';';
            $sql[] = '';

            $columns = $schema->getColumnListing($tableName);

            if ($columns === []) {
                $sql[] = '';
                continue;
            }

            $quotedColumns = array_map(
                fn(string $column): string => $grammar->wrap($column),
                $columns
            );
            $columnSql = implode(', ', $quotedColumns);

            // Order by the first column only when it is safe to do so.
            // Prefer a primary key column if the schema exposes one;
            // otherwise omit ordering to avoid failures on non-indexed
            // or non-scalar first columns.
            $orderBy = $this->resolveOrderColumn($schema, $tableName, $columns);

            $query = $connection->table($tableName);

            if ($orderBy !== null) {
                $query->orderBy($orderBy);
            }

            $query->chunk(500, function ($records) use (&$sql, $columns, $quotedTable, $columnSql, $pdo): void {
                foreach ($records as $record) {
                    $values = [];

                    foreach ($columns as $column) {
                        $value = $record->{$column};

                        if ($value === null) {
                            $values[] = 'NULL';
                        } elseif (is_bool($value)) {
                            $values[] = $value ? '1' : '0';
                        } elseif (is_int($value) || is_float($value)) {
                            $values[] = (string) $value;
                        } else {
                            $values[] = $pdo->quote((string) $value);
                        }
                    }

                    $sql[] = sprintf(
                        'INSERT INTO %s (%s) VALUES (%s);',
                        $quotedTable,
                        $columnSql,
                        implode(', ', $values)
                    );
                }
            });

            $sql[] = '';
        }

        $sql[] = 'SET FOREIGN_KEY_CHECKS=1;';
        $sql[] = '';

        return implode("\n", $sql);
    }

    /**
     * Resolve a safe column to order rows by when streaming a table.
     *
     * Returns the first primary-key column if the schema exposes one,
     * otherwise the first column, otherwise null (no ordering).
     */
    protected function resolveOrderColumn(
        \Illuminate\Database\Schema\Builder $schema,
        string $tableName,
        array $columns
    ): ?string {
        try {
            $indexes = $schema->getIndexes($tableName);

            foreach ($indexes as $index) {
                if (($index['primary'] ?? false) === true && !empty($index['columns'])) {
                    $primary = $index['columns'][0];

                    if (in_array($primary, $columns, true)) {
                        return $primary;
                    }
                }
            }
        } catch (Throwable) {
            // Schema introspection is best-effort; fall through.
        }

        return $columns[0] ?? null;
    }
}