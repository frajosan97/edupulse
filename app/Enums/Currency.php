<?php

declare(strict_types=1);

namespace App\Enums;

enum Currency: string
{
    case KES = 'KES';

    public function label(): string
    {
        return match ($this) {
            self::KES => 'KES - Kenyan Shilling',
        };
    }

    /** @return array<int, array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(
            fn(self $c): array => [
                'value' => $c->value,
                'label' => $c->label(),
            ],
            self::cases(),
        );
    }

    public static function default(): self
    {
        return self::KES;
    }

    public static function defaultCode(): string
    {
        return self::default()->value;
    }

    /** @return list<string> */
    public static function codes(): array
    {
        return array_column(self::cases(), 'value');
    }
}