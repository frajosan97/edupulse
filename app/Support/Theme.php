<?php

declare(strict_types=1);

namespace App\Support;

class Theme
{
    /**
     * Determine the best contrasting foreground color.
     */
    public static function foregroundFor(?string $color): string
    {
        $hex = ltrim(trim((string) $color), '#');

        if (!preg_match('/^([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/', $hex)) {
            return '#ffffff';
        }

        if (strlen($hex) === 3) {
            $hex = $hex[0] . $hex[0]
                . $hex[1] . $hex[1]
                . $hex[2] . $hex[2];
        }

        $r = hexdec(substr($hex, 0, 2)) / 255;
        $g = hexdec(substr($hex, 2, 2)) / 255;
        $b = hexdec(substr($hex, 4, 2)) / 255;

        $linearize = static fn(float $value): float =>
            $value <= 0.04045
            ? $value / 12.92
            : pow(($value + 0.055) / 1.055, 2.4);

        $luminance =
            0.2126 * $linearize($r)
            + 0.7152 * $linearize($g)
            + 0.0722 * $linearize($b);

        return $luminance > 0.179
            ? '#172033'
            : '#ffffff';
    }
}
