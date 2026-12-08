<?php

namespace App\Exports;

use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Concerns\Export;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;

class TenantDatabaseExport implements Export, WithMultipleSheets
{
    public function sheets(): array
    {
        $connection = DB::connection('tenant');

        $database = $connection->getDatabaseName();

        $tables = $connection->select(
            'SELECT TABLE_NAME
             FROM information_schema.TABLES
             WHERE TABLE_SCHEMA = ?
             AND TABLE_TYPE = ?
             ORDER BY TABLE_NAME',
            [$database, 'BASE TABLE']
        );

        $sheets = [];

        $usedTitles = [];

        foreach ($tables as $table) {
            $tableName = $table->TABLE_NAME;

            // Excel worksheet names cannot contain these characters.
            $title = preg_replace('/[\\\\\/?*\[\]:]/', '_', $tableName);

            // Excel worksheet titles have a maximum length of 31 characters.
            $title = mb_substr($title, 0, 31);

            // Ensure worksheet titles are unique.
            $baseTitle = $title;
            $counter = 1;

            while (in_array(mb_strtolower($title), $usedTitles, true)) {
                $suffix = '_' . $counter++;
                $title = mb_substr(
                    $baseTitle,
                    0,
                    31 - mb_strlen($suffix)
                ) . $suffix;
            }

            $usedTitles[] = mb_strtolower($title);

            $sheets[] = new TenantDatabaseTableExport(
                $tableName,
                $title
            );
        }

        return $sheets;
    }
}
