<?php

namespace App\Http\Requests\Landlord\Module;

use App\Models\Landlord\Module;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateModuleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $module = $this->route('module');
        $moduleId = $module instanceof Module
            ? $module->getKey()
            : $module;

        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],

            'slug' => [
                'sometimes',
                'required',
                'string',
                'max:255',
                'alpha_dash',
                Rule::unique('modules', 'slug')
                    ->ignore($moduleId)
                    ->whereNull('deleted_at'),
            ],

            'code' => [
                'sometimes',
                'required',
                'string',
                'max:100',
                Rule::unique('modules', 'code')
                    ->ignore($moduleId)
                    ->whereNull('deleted_at'),
            ],

            'order_number' => ['sometimes', 'integer', 'min:0'],
            'icon' => ['sometimes', 'nullable', 'string', 'max:100'],
            'description' => ['sometimes', 'nullable', 'string'],

            'base_price' => ['sometimes', 'required', 'numeric', 'min:0'],
            'included_students' => ['sometimes', 'integer', 'min:0'],
            'per_student_price' => ['sometimes', 'numeric', 'min:0'],
            'max_bill_amount' => ['sometimes', 'nullable', 'numeric', 'min:0'],

            'featured' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],

            'features' => ['sometimes', 'array'],
            'features.*' => ['required', 'string', 'max:255'],
        ];
    }
}
