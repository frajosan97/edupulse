<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Settings;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSchoolContactRequest extends FormRequest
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
            'contact_type' => [
                'required',
                'string',
                Rule::in([
                    'phone',
                    'email',
                    'address',
                    'website',
                    'facebook',
                    'twitter',
                    'instagram',
                    'linkedin',
                    'youtube',
                    'whatsapp',
                    'telegram',
                    'other',
                ])
            ],
            'label' => ['nullable', 'string', 'max:255'],
            'value' => ['required', 'string', 'max:255'],
            'is_primary' => ['boolean'],
            'is_public' => ['boolean'],
            'display_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            'is_active' => ['boolean'],
        ];
    }
}