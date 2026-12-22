<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class SchoolTheme extends Model
{
    use HasFactory;
    use SoftDeletes;

    protected $fillable = [
        'name',
        'primary_color',
        'secondary_color',
        'accent_color',
        'text_color',
        'background_color',
        'font_family',
        'settings',
    ];

    protected $appends = [
        'css_variables',
    ];

    /**
     * Default school theme values.
     *
     * These values are the backend source of truth.
     */
    public const DEFAULTS = [
        'name' => 'Default Theme',
        'primary_color' => '#0071BC',
        'secondary_color' => '#16a34a',
        'accent_color' => '#f59e0b',
        'text_color' => '#111827',
        'background_color' => '#ffffff',
        'font_family' => 'Inter, sans-serif',
        'settings' => [],
    ];

    protected function casts(): array
    {
        return [
            'settings' => 'array',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Singleton
    |--------------------------------------------------------------------------
    */

    protected static function booted(): void
    {
        static::creating(function (self $theme): bool {
            return !static::query()->exists();
        });
    }

    public static function getOrCreateSingleton(): self
    {
        return static::query()->firstOrCreate(
            [],
            self::DEFAULTS,
        );
    }

    public static function default(): self
    {
        return self::getOrCreateSingleton();
    }

    /*
    |--------------------------------------------------------------------------
    | Tenant CSS Variables
    |--------------------------------------------------------------------------
    |
    | Only institution branding is generated here.
    | Global surfaces and light/dark appearance belong to app.css.
    |
    */

    public function getCssVariablesAttribute(): string
    {
        $primary = $this->safeColor(
            $this->primary_color,
            self::DEFAULTS['primary_color'],
        );

        $secondary = $this->safeColor(
            $this->secondary_color,
            self::DEFAULTS['secondary_color'],
        );

        $accent = $this->safeColor(
            $this->accent_color,
            self::DEFAULTS['accent_color'],
        );

        $font = $this->safeFontFamily(
            $this->font_family,
        );

        $variables = [
            '--primary' => $primary,
            '--primary-foreground' => $this->foregroundFor($primary),

            '--secondary' => $secondary,
            '--secondary-foreground' => $this->foregroundFor($secondary),

            '--accent' => $accent,
            '--accent-foreground' => $this->foregroundFor($accent),

            '--tenant-font-family' => $font,
        ];

        $css = ":root {\n";

        foreach ($variables as $property => $value) {
            $css .= "    {$property}: {$value};\n";
        }

        return $css . '}';
    }

    /*
    |--------------------------------------------------------------------------
    | CSS Value Validation
    |--------------------------------------------------------------------------
    */

    private function safeColor(?string $color, string $fallback): string
    {
        $color = trim((string) $color);

        if (preg_match('/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/', $color)) {
            return strtolower($color);
        }

        return strtolower($fallback);
    }

    private function safeFontFamily(?string $font): string
    {
        $font = trim((string) $font);

        if (
            $font !== ''
            && preg_match('/\A[\pL\pN\s,"\x27-]+\z/u', $font)
        ) {
            return $font;
        }

        return self::DEFAULTS['font_family'];
    }

    /*
    |--------------------------------------------------------------------------
    | Contrast Foreground
    |--------------------------------------------------------------------------
    */

    private function foregroundFor(string $hex): string
    {
        $hex = ltrim($hex, '#');

        if (strlen($hex) === 3) {
            $hex = sprintf(
                '%s%s%s%s%s%s',
                $hex[0],
                $hex[0],
                $hex[1],
                $hex[1],
                $hex[2],
                $hex[2],
            );
        }

        $red = hexdec(substr($hex, 0, 2)) / 255;
        $green = hexdec(substr($hex, 2, 2)) / 255;
        $blue = hexdec(substr($hex, 4, 2)) / 255;

        $channels = [$red, $green, $blue];

        $luminance = 0;

        foreach ($channels as $index => $channel) {
            $channel = $channel <= 0.04045
                ? $channel / 12.92
                : (($channel + 0.055) / 1.055) ** 2.4;

            $weight = [0.2126, 0.7152, 0.0722][$index];

            $luminance += $channel * $weight;
        }

        $whiteContrast = 1.05 / ($luminance + 0.05);
        $blackContrast = ($luminance + 0.05) / 0.05;

        return $whiteContrast >= $blackContrast
            ? '#ffffff'
            : '#111827';
    }
}
