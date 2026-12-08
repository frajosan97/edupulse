<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant\Settings;

use App\Models\SchoolImage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin SchoolImage
 */
class SchoolImageResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,

            // Classification
            'image_type' => $this->image_type,

            // Storage
            'disk' => $this->disk,
            'image_path' => $this->image_path,
            'url' => $this->url,
            'provider' => $this->provider,
            'provider_asset_id' => $this->provider_asset_id,

            // Image metadata
            'image_size' => $this->image_size,
            'image_width' => $this->image_width,
            'image_height' => $this->image_height,

            // Accessibility and captions
            'alt_text' => $this->alt_text,
            'caption' => $this->caption,

            // Slide content
            'title' => $this->title,
            'subtitle' => $this->subtitle,
            'description' => $this->description,

            // Call-to-action
            'button_text' => $this->button_text,
            'button_url' => $this->button_url,
            'open_in_new_tab' => (bool) $this->open_in_new_tab,

            // Appearance
            'background_overlay' => $this->background_overlay,

            // Display settings
            'display_order' => $this->display_order,
            'is_public' => (bool) $this->is_public,
            'is_active' => (bool) $this->is_active,

            // Scheduling
            'start_date' => $this->start_date?->toISOString(),
            'end_date' => $this->end_date?->toISOString(),
            'is_current' => $this->is_current,

            // Timestamps
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
