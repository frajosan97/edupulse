<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Settings;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SchoolThemeResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'primary_color' => $this->primary_color,
            'secondary_color' => $this->secondary_color,
            'accent_color' => $this->accent_color,
            'text_color' => $this->text_color,
            'background_color' => $this->background_color,
            'font_family' => $this->font_family,
            'settings' => $this->settings ?? [],
            'css_variables' => $this->css_variables,
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}