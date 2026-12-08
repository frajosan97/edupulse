<?php

namespace App\Http\Requests\Landlord\Module;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreModuleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],

            'slug' => [
                'required',
                'string',
                'max:255',
                'alpha_dash',
                Rule::unique('modules', 'slug')->whereNull('deleted_at'),
            ],

            'code' => [
                'required',
                'string',
                'max:100',
                Rule::unique('modules', 'code')->whereNull('deleted_at'),
            ],

            'order_number' => ['sometimes', 'integer', 'min:0'],
            'icon' => ['nullable', 'string', 'max:100'],
            'description' => ['nullable', 'string'],

            'base_price' => ['required', 'numeric', 'min:0'],
            'included_students' => ['sometimes', 'integer', 'min:0'],
            'per_student_price' => ['sometimes', 'numeric', 'min:0'],
            'max_bill_amount' => ['nullable', 'numeric', 'min:0'],

            'featured' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],

            'features' => ['sometimes', 'array'],
            'features.*' => ['required', 'string', 'max:255'],
        ];
    }
}
