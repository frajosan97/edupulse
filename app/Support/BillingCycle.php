<?php

declare(strict_types=1);

namespace App\Support;

use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
use InvalidArgumentException;

final class BillingCycle
{
    public const MONTHLY = 'monthly';
    public const QUARTERLY = 'quarterly';
    public const ANNUAL = 'annual';

    public const ALL = [
        self::MONTHLY,
        self::QUARTERLY,
        self::ANNUAL,
    ];

    /**
     * Convert an annual price into the given billing cycle.
     */
    public static function fromAnnual(float $annual, string $cycle): float
    {
        return match ($cycle) {
            self::MONTHLY => round($annual / 12, 2),
            self::QUARTERLY => round($annual / 4, 2),
            self::ANNUAL => round($annual, 2),
            default => throw new InvalidArgumentException(
                "Unsupported billing cycle: {$cycle}"
            ),
        };
    }

    /**
     * Number of cycles per year (inverse multiplier).
     */
    public static function perYear(string $cycle): int
    {
        return match ($cycle) {
            self::MONTHLY => 12,
            self::QUARTERLY => 4,
            self::ANNUAL => 1,
            default => throw new InvalidArgumentException(
                "Unsupported billing cycle: {$cycle}"
            ),
        };
    }

    /**
     * Compute the next expiry for a given cycle from a start date.
     */
    public static function expiry(
        string $cycle,
        CarbonInterface $start
    ): Carbon {
        $date = Carbon::instance($start);

        return match ($cycle) {
            self::MONTHLY => $date->addMonth(),
            self::QUARTERLY => $date->addMonths(3),
            self::ANNUAL => $date->addYear(),
            default => throw new InvalidArgumentException(
                "Unsupported billing cycle: {$cycle}"
            ),
        };
    }

    public static function isValid(string $cycle): bool
    {
        return in_array($cycle, self::ALL, true);
    }
}