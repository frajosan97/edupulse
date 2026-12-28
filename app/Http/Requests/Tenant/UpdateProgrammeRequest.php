<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Programme;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateProgrammeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('programme')) ?? false;
    }

    public function rules(): array
    {
        $programme = $this->route('programme');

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
                Rule::unique('programmes', 'code')
                    ->ignore($programme?->id)
                    ->whereNull('deleted_at'),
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