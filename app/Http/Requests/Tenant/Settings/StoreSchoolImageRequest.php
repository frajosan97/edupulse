<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Settings;

use App\Models\SchoolImage;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSchoolImageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'image_type' => [
                'required',
                'string',
                Rule::in(array_keys(SchoolImage::typeOptions())),
            ],

            // Upload an image from the device.
            'image' => [
                'required_without:image_path',
                'nullable',
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp,gif',
                'max:5120',
            ],

            // Alternatively, provide an external image URL.
            'image_path' => [
                'required_without:image',
                'nullable',
                'url',
                'max:2048',
            ],

            'disk' => [
                'nullable',
                'string',
                Rule::in(array_keys(SchoolImage::diskOptions())),
            ],

            'provider' => [
                'nullable',
                'string',
                Rule::in(array_keys(SchoolImage::providerOptions())),
            ],

            'provider_asset_id' => [
                'nullable',
                'string',
                'max:255',
            ],

            'alt_text' => ['nullable', 'string', 'max:255'],
            'caption' => ['nullable', 'string', 'max:1000'],

            // Slide content
            'title' => ['nullable', 'string', 'max:255'],
            'subtitle' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],

            // Call to action
            'button_text' => ['nullable', 'string', 'max:100'],
            'button_url' => ['nullable', 'url', 'max:2048'],
            'open_in_new_tab' => ['sometimes', 'boolean'],

            // Appearance
            'background_overlay' => [
                'nullable',
                'integer',
                'between:0,100',
            ],

            // Display
            'display_order' => ['nullable', 'integer', 'min:0'],
            'is_public' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],

            // Scheduling
            'start_date' => ['nullable', 'date'],
            'end_date' => [
                'nullable',
                'date',
                'after_or_equal:start_date',
            ],
        ];
    }
}
