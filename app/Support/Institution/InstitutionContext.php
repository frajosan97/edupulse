<?php

declare(strict_types=1);

namespace App\Support\Institution;

use App\Enums\InstitutionType;
use App\Models\SchoolProfile;
use App\Models\User;
use InvalidArgumentException;

final class InstitutionContext
{
    public const SCHOOL_LEVELS = [
        User::INSTITUTION_PRIMARY,
        User::INSTITUTION_SECONDARY,
    ];

    public const TERTIARY_LEVELS = [
        User::INSTITUTION_COLLEGE,
        User::INSTITUTION_UNIVERSITY,
    ];

    /**
     * Resolve the institution type exactly like StudentService does:
     *   SchoolProfile.institution_type → tenant.institution_type → default.
     */
    public static function level(): string
    {
        if (!tenancy()->initialized) {
            return User::INSTITUTION_PRIMARY;
        }

        $profileType = SchoolProfile::query()->value('institution_type');
        $tenantType = tenancy()->tenant->institution_type ?? null;

        $level = self::normalize($profileType) ?? self::normalize($tenantType);

        if (
            $level === null || !in_array($level, [
                ...self::SCHOOL_LEVELS,
                ...self::TERTIARY_LEVELS,
            ], true)
        ) {
            throw new InvalidArgumentException(
                'A valid institution type must be configured in the school profile.'
            );
        }

        return $level;
    }

    public static function isSchool(): bool
    {
        return in_array(self::level(), self::SCHOOL_LEVELS, true);
    }

    public static function isTertiary(): bool
    {
        return in_array(self::level(), self::TERTIARY_LEVELS, true);
    }

    /** Folder used by the dashboard TSX resolver: primary_secondary | tertiary */
    public static function folder(): string
    {
        return self::isTertiary() ? 'tertiary' : 'primary_secondary';
    }

    private static function normalize(mixed $value): ?string
    {
        if ($value instanceof InstitutionType) {
            return $value->value;
        }

        return is_string($value) && $value !== '' ? $value : null;
    }
}