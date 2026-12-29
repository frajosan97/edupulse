<?php

declare(strict_types=1);

namespace App\Support;

use App\Services\ActiveContextService;
use Illuminate\Support\Carbon;

class ReportContext
{
    /**
     * Build the shared view data every PDF report needs.
     *
     * @param  array<string, mixed>  $payload
     * @return array<string, mixed>
     */
    public static function make(array $payload = []): array
    {
        $context = app(ActiveContextService::class)->resolve();

        $data = $context['data'] ?? [];
        $contacts = $data['contacts'] ?? [];
        $themes = $data['themes'] ?? [];
        $images = $data['images'] ?? [];

        $primary = self::color($themes['primary_color'] ?? null, '#0071BC');

        $colors = [
            'primary' => $primary,
            'primary_soft' => $primary . '1A',
            'secondary' => self::color($themes['secondary_color'] ?? null, '#16a34a'),
            'accent' => self::color($themes['accent_color'] ?? null, '#f59e0b'),
            'slate_900' => self::color($themes['text_color'] ?? null, '#111827'),
            'slate_700' => '#334155',
            'slate_500' => '#64748b',
            'slate_200' => '#e2e8f0',
            'slate_50' => '#f8fafc',
            'red' => '#dc2626',
            'red_dark' => '#991b1b',
        ];

        $schoolName = $contacts['name']
            ?? $data['platform_name']
            ?? 'School';

        $brand = [
            'name' => $schoolName,
            'short_name' => $contacts['abbreviation']
                ?? $data['platform_name']
                ?? $schoolName,
            'county' => $schoolName,
            'tagline' => $contacts['motto'] ?? '',
            'generated_by' => $data['platform_name']
                ?? $contacts['name']
                ?? 'EduPulse',
            'confidential' => 'Confidential',
        ];

        $logoUrl = $images['logo'] ?? null;
        $logoPath = $logoUrl;
        $logoDataUri = self::toDataUri($logoPath, $logoUrl);

        $normalizedContacts = [
            'name' => $contacts['name'] ?? $schoolName,
            'abbreviation' => $contacts['abbreviation'] ?? '',
            'phone' => $contacts['phone'] ?? '',
            'email' => $contacts['email'] ?? '',
            'address' => $contacts['address'] ?? '',
            'motto' => $contacts['motto'] ?? '',
            'mission' => $contacts['mission'] ?? '',
            'vision' => $contacts['vision'] ?? '',
            'description' => $contacts['description'] ?? '',
            'gbv_helpline' => $contacts['gbv_helpline'] ?? $contacts['phone'] ?? '',
            'police' => $contacts['police'] ?? '',
            'child_helpline' => $contacts['child_helpline'] ?? '',
        ];

        $base = [
            'brand' => $brand,
            'colors' => $colors,
            'contacts' => $normalizedContacts,
            'themes' => $themes,
            'images' => $images,
            'logoUrl' => $logoUrl,
            'logoPath' => $logoPath,
            'logoDataUri' => $logoDataUri,
            'generatedAt' => Carbon::now(),
            'context' => $context,
            'isLandlord' => (bool) ($context['is_landlord'] ?? false),
        ];

        return array_replace($base, $payload);
    }

    private static function color(?string $value, string $fallback): string
    {
        if ($value === null || $value === '') {
            return $fallback;
        }

        $value = trim($value);

        if (preg_match('/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/', $value)) {
            if (strlen($value) === 4) {
                $value = '#' . $value[1] . $value[1]
                    . $value[2] . $value[2]
                    . $value[3] . $value[3];
            }

            return substr($value, 0, 7);
        }

        return $fallback;
    }

    /**
     * Convert a local image path to a base64 data URI.
     * Falls back to the remote URL if the file can't be read.
     */
    private static function toDataUri(?string $logoPath, ?string $logoUrl = null): ?string
    {
        if ($logoPath && is_file($logoPath) && is_readable($logoPath)) {
            $mime = mime_content_type($logoPath) ?: 'image/png';
            $data = @file_get_contents($logoPath);

            if ($data !== false) {
                return 'data:' . $mime . ';base64,' . base64_encode($data);
            }
        }

        // Fallback to remote URL if provided
        if ($logoUrl && (str_starts_with($logoUrl, 'http://') || str_starts_with($logoUrl, 'https://'))) {
            return $logoUrl;
        }

        return null;
    }
}