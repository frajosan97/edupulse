<?php

declare(strict_types=1);

namespace App\Enums;

enum InstitutionType: string
{
    case Primary = 'primary';
    case Secondary = 'secondary';
    case College = 'college';
    case University = 'university';

    public function label(): string
    {
        return match ($this) {
            self::Primary => 'Primary School',
            self::Secondary => 'Secondary School',
            self::College => 'College',
            self::University => 'University',
        };
    }

    public function shortLabel(): string
    {
        return match ($this) {
            self::Primary => 'Primary',
            self::Secondary => 'Secondary',
            self::College => 'College',
            self::University => 'University',
        };
    }

    /**
     * Whether this institution awards university-style honours
     * (First Class Honours, Second Class Upper, etc.).
     */
    public function awardsHonours(): bool
    {
        return $this === self::University;
    }

    /**
     * Whether this institution uses competency/expectation-band
     * vocabulary instead of award names.
     */
    public function usesExpectationBands(): bool
    {
        return $this === self::Primary || $this === self::Secondary;
    }

    /**
     * @return array<int, array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn(self $case) => [
                'value' => $case->value,
                'label' => $case->label(),
            ],
            self::cases(),
        );
    }
}