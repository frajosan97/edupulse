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
     * Whether this institution type uses classes.
     */
    public function usesClasses(): bool
    {
        return $this === self::Primary || $this === self::Secondary;
    }

    /**
     * The markable type string used by exam mark items for this
     * institution type: "subject" for primary/secondary, "unit"
     * for college/university.
     */
    public function markableType(): string
    {
        return match ($this) {
            self::Primary, self::Secondary => 'subject',
            self::College, self::University => 'unit',
        };
    }

    /**
     * The scope types valid for this institution type.
     *
     * @return array<int, string>
     */
    public function allowedScopeTypes(): array
    {
        return match ($this) {
            self::Primary, self::Secondary => ['subject', 'class'],
            self::College, self::University => ['unit', 'programme', 'course', 'department'],
        };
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