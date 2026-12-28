<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Programme;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreProgrammeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', Programme::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'department_id' => [
                'required',
                'integer',
                Rule::exists('departments', 'id')->whereNull('deleted_at'),
            ],
            'grading_system_id' => [
                'nullable',
                'integer',
                Rule::exists('grading_systems', 'id'),
            ],
            'name' => ['required', 'string', 'max:255'],
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('programmes', 'code')->whereNull('deleted_at'),
            ],
            'award_type' => ['required', 'string', Rule::in(Programme::AWARD_TYPES)],
            'duration_value' => ['nullable', 'integer', 'min:1', 'max:12'],
            'duration_unit' => ['nullable', 'string', Rule::in(['months', 'years'])],
            'total_credit_hours' => ['nullable', 'integer', 'min:1'],
            'description' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['boolean'],
        ];
    }
}