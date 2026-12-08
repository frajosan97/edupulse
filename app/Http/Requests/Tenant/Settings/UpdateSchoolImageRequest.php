<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Settings;

use App\Models\SchoolImage;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSchoolImageRequest extends FormRequest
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
                'sometimes',
                'required',
                'string',
                Rule::in(array_keys(SchoolImage::typeOptions())),
            ],

            // Optional replacement upload.
            'image' => [
                'sometimes',
                'nullable',
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp,gif',
                'max:5120',
            ],

            // Optional replacement external URL.
            'image_path' => [
                'sometimes',
                'nullable',
                'url',
                'max:2048',
            ],

            'disk' => [
                'sometimes',
                'required',
                'string',
                Rule::in(array_keys(SchoolImage::diskOptions())),
            ],

            'provider' => [
                'sometimes',
                'nullable',
                'string',
                Rule::in(array_keys(SchoolImage::providerOptions())),
            ],

            'provider_asset_id' => [
                'sometimes',
                'nullable',
                'string',
                'max:255',
            ],

            'alt_text' => ['sometimes', 'nullable', 'string', 'max:255'],
            'caption' => ['sometimes', 'nullable', 'string', 'max:1000'],

            // Slide content
            'title' => ['sometimes', 'nullable', 'string', 'max:255'],
            'subtitle' => ['sometimes', 'nullable', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],

            // Call to action
            'button_text' => ['sometimes', 'nullable', 'string', 'max:100'],
            'button_url' => ['sometimes', 'nullable', 'url', 'max:2048'],
            'open_in_new_tab' => ['sometimes', 'boolean'],

            // Appearance
            'background_overlay' => [
                'sometimes',
                'nullable',
                'integer',
                'between:0,100',
            ],

            // Display
            'display_order' => ['sometimes', 'integer', 'min:0'],
            'is_public' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],

            // Scheduling
            'start_date' => ['sometimes', 'nullable', 'date'],
            'end_date' => [
                'sometimes',
                'nullable',
                'date',
                'after_or_equal:start_date',
            ],
        ];
    }
}
