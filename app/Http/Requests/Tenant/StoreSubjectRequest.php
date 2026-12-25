<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Subject;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSubjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Subject::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'department_id' => [
                'nullable',
                'integer',
                Rule::exists('departments', 'id')->whereNull('deleted_at'),
            ],

            'name' => ['required', 'string', 'max:120'],
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('subjects', 'code')->whereNull('deleted_at'),
            ],
            'short_name' => ['nullable', 'string', 'max:20'],
            'description' => ['nullable', 'string', 'max:500'],

            'curriculum_id' => [
                'required',
                'integer',
                Rule::exists('curricula', 'id'),
            ],
            'pathway_id' => [
                'nullable',
                'integer',
                Rule::exists('pathways', 'id'),
            ],
            'grading_system_id' => [
                'nullable',
                'integer',
                Rule::exists('grading_systems', 'id')->whereNull('deleted_at'),
            ],

            'type' => ['required', 'string', Rule::in(Subject::TYPES)],

            'has_theory' => ['boolean'],
            'has_practical' => ['boolean'],
            'theory_hours' => ['nullable', 'integer', 'min:0'],
            'practical_hours' => ['nullable', 'integer', 'min:0'],

            'passing_score' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'max_score' => ['nullable', 'numeric', 'min:0', 'max:100'],

            'theory_weightage' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'practical_weightage' => ['nullable', 'numeric', 'min:0', 'max:100'],

            'is_active' => ['boolean'],
        ];
    }
}