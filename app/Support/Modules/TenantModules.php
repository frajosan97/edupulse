<?php

declare(strict_types=1);

namespace App\Support\Modules;

use Illuminate\Support\Facades\Schema;

/**
 * Resolves which modules are active for the current tenant.
 *
 * Strategy (first match wins):
 *   1. `tenant->modules` JSON/array column, if present.
 *   2. A `tenant_modules` pivot table, if present.
 *   3. Fallback: all modules whose tables actually exist (dev safety).
 */
final class TenantModules
{
    private static ?array $cache = null;

    public static function fresh(): void
    {
        self::$cache = null;
    }

    /** @return list<string> */
    public static function forCurrentTenant(): array
    {
        if (self::$cache !== null) {
            return self::$cache;
        }

        $tenant = tenancy()->tenant;

        if (!$tenant) {
            return self::$cache = [];
        }

        // 1. JSON / array column on tenant
        $modules = $tenant->modules ?? null;

        if (is_string($modules)) {
            $decoded = json_decode($modules, true);
            $modules = is_array($decoded) ? $decoded : null;
        }

        if (is_array($modules)) {
            return self::$cache = array_values(array_intersect($modules, ModuleRegistry::all()));
        }

        // 2. Pivot table
        try {
            if (Schema::connection('tenant')->hasTable('tenant_modules')) {
                $modules = \DB::connection('tenant')
                    ->table('tenant_modules')
                    ->where('tenant_id', $tenant->id)
                    ->pluck('module')
                    ->all();

                return self::$cache = array_values(array_intersect($modules, ModuleRegistry::all()));
            }
        } catch (\Throwable $e) {
            // Ignore — fall through to capability detection.
        }

        // 3. Capability detection: module is active iff ANY of its tables exist.
        $active = [];

        foreach (ModuleRegistry::TABLES as $module => $tables) {
            foreach ($tables as $table) {
                try {
                    if (Schema::connection('tenant')->hasTable($table)) {
                        $active[] = $module;
                        break;
                    }
                } catch (\Throwable $e) {
                    // Ignore
                }
            }
        }

        // Analytics has no tables — treat as active if it is in the tenant column
        // or if any other module is active.
        if ($active !== [] && !in_array(ModuleRegistry::ANALYTICS, $active, true)) {
            $active[] = ModuleRegistry::ANALYTICS;
        }

        return self::$cache = array_values(array_unique($active));
    }

    public static function has(string $module): bool
    {
        return in_array($module, self::forCurrentTenant(), true);
    }

    /** @param list<string> $modules */
    public static function hasAny(array $modules): bool
    {
        return array_intersect($modules, self::forCurrentTenant()) !== [];
    }

    /** @return array<string, bool> */
    public static function map(): array
    {
        $active = self::forCurrentTenant();

        return collect(ModuleRegistry::all())
            ->mapWithKeys(fn(string $m) => [$m => in_array($m, $active, true)])
            ->all();
    }
}