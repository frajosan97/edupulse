<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Exam;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateExamRequest extends FormRequest
{
    public function authorize(): bool
    {
        $exam = $this->exam();

        return $exam !== null
            && ($this->user()?->can('update', $exam) ?? false);
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $exam = $this->exam();

        if ($exam === null) {
            return [];
        }

        $yearId = $this->input('academic_year_id', $exam->academic_year_id);

        return [
            'academic_year_id' => ['sometimes', 'integer', Rule::exists('academic_years', 'id')],
            'academic_period_id' => ['nullable', 'integer', Rule::exists('academic_periods', 'id')],
            'grading_system_id' => ['nullable', 'integer', Rule::exists('grading_systems', 'id')->whereNull('deleted_at')],
            'name' => ['sometimes', 'string', 'max:180'],
            'code' => [
                'sometimes',
                'string',
                'max:60',
                Rule::unique('exams', 'code')
                    ->where('academic_year_id', $yearId)
                    ->whereNull('deleted_at')
                    ->ignore($exam->id),
            ],
            'exam_type' => ['sometimes', 'string', Rule::in(Exam::EXAM_TYPES)],
            'weight_percentage' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'paper_number' => ['nullable', 'string', 'max:20'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'duration_minutes' => ['nullable', 'integer', 'min:1'],
            'status' => ['sometimes', 'string', Rule::in(Exam::STATUSES)],
            'instructions' => ['nullable', 'string', 'max:2000'],

            'scopes' => ['nullable', 'array'],
            'scopes.*.scope_type' => ['required', 'string', Rule::in(['class', 'programme', 'course', 'department'])],
            'scopes.*.scope_id' => ['required', 'integer'],
        ];
    }

    private function exam(): ?Exam
    {
        $route = $this->route('exam') ?? $this->route('exam');

        return $route instanceof Exam ? $route : null;
    }
}