<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateUnitRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('unit')) ?? false;
    }

    public function rules(): array
    {
        $unit = $this->route('unit');

        return [
            'programme_id' => [
                'required',
                'integer',
                Rule::exists('programmes', 'id')->whereNull('deleted_at'),
            ],
            'course_id' => [
                'nullable',
                'integer',
                Rule::exists('courses', 'id')->whereNull('deleted_at'),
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
                Rule::unique('units', 'code')
                    ->ignore($unit?->id)
                    ->whereNull('deleted_at'),
            ],
            'credit_hours' => ['nullable', 'integer', 'min:1', 'max:20'],
            'contact_hours' => ['nullable', 'integer', 'min:1', 'max:200'],
            'description' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['boolean'],
        ];
    }
}