<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\Landlord\Tenant;
use Illuminate\Support\Str;
use Stancl\Tenancy\Contracts\UniqueIdentifierGenerator;

final class TenantIdGenerator implements UniqueIdentifierGenerator
{
    private const PREFIX_LENGTH = 8;
    private const RANDOM_LENGTH = 6;
    private const FALLBACK_PREFIX = 'tenant';

    /**
     * Generate a unique tenant ID using the institution name.
     */
    public static function fromName(string $name): string
    {
        $normalized = Str::lower(
            preg_replace('/[^a-z0-9]/', '', Str::ascii($name)) ?? ''
        );

        $prefix = substr(
            $normalized ?: self::FALLBACK_PREFIX,
            0,
            self::PREFIX_LENGTH
        );

        do {
            $id = $prefix . '_' . Str::lower(
                Str::random(self::RANDOM_LENGTH)
            );
        } while (
            Tenant::withoutGlobalScopes()
                ->whereKey($id)
                ->exists()
        );

        return $id;
    }

    /**
     * Generate the unique identifier for a tenant resource.
     */
    public static function generate($resource): string
    {
        return self::fromName(
            (string) ($resource->name ?? '')
        );
    }
}
