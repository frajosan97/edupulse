<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Subject;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSubjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Subject|null $subject */
        $subject = $this->route('subject');

        return $subject !== null
            && ($this->user()?->can('update', $subject) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Subject $subject */
        $subject = $this->route('subject');

        return [
            'department_id' => [
                'nullable',
                'integer',
                Rule::exists('departments', 'id')->whereNull('deleted_at'),
            ],

            'name' => ['sometimes', 'string', 'max:120'],
            'code' => [
                'sometimes',
                'string',
                'max:50',
                Rule::unique('subjects', 'code')
                    ->whereNull('deleted_at')
                    ->ignore($subject->id),
            ],
            'short_name' => ['nullable', 'string', 'max:20'],
            'description' => ['nullable', 'string', 'max:500'],

            'curriculum_id' => ['sometimes', 'integer', Rule::exists('curricula', 'id')],
            'pathway_id' => ['nullable', 'integer', Rule::exists('pathways', 'id')],
            'grading_system_id' => [
                'nullable',
                'integer',
                Rule::exists('grading_systems', 'id')->whereNull('deleted_at'),
            ],

            'type' => ['sometimes', 'string', Rule::in(Subject::TYPES)],

            'has_theory' => ['sometimes', 'boolean'],
            'has_practical' => ['sometimes', 'boolean'],
            'theory_hours' => ['nullable', 'integer', 'min:0'],
            'practical_hours' => ['nullable', 'integer', 'min:0'],

            'passing_score' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'max_score' => ['nullable', 'numeric', 'min:0', 'max:100'],

            'theory_weightage' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'practical_weightage' => ['nullable', 'numeric', 'min:0', 'max:100'],

            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}