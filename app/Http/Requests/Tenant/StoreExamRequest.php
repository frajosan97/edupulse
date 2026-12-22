<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Exam;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreExamRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Exam::class) ?? false;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'academic_year_id' => [
                'required',
                'integer',
                Rule::exists('academic_years', 'id'),
            ],

            'academic_period_id' => [
                'nullable',
                'integer',
                Rule::exists('academic_periods', 'id'),
            ],

            'grading_system_id' => [
                'nullable',
                'integer',
                Rule::exists('grading_systems', 'id')
                    ->whereNull('deleted_at'),
            ],

            'name' => [
                'required',
                'string',
                'max:180',
            ],

            'exam_type' => [
                'required',
                'string',
                Rule::in(Exam::EXAM_TYPES),
            ],

            'weight_percentage' => [
                'nullable',
                'numeric',
                'min:0',
                'max:100',
            ],

            'paper_number' => [
                'nullable',
                'string',
                'max:20',
            ],

            'start_date' => [
                'nullable',
                'date',
            ],

            'end_date' => [
                'nullable',
                'date',
                'after_or_equal:start_date',
            ],

            'duration_minutes' => [
                'nullable',
                'integer',
                'min:1',
            ],

            'status' => [
                'required',
                'string',
                Rule::in(Exam::STATUSES),
            ],

            'instructions' => [
                'nullable',
                'string',
                'max:2000',
            ],

            'scopes' => [
                'nullable',
                'array',
            ],

            'scopes.*.scope_type' => [
                'required',
                'string',
                Rule::in([
                    'class',
                    'programme',
                    'course',
                    'department',
                ]),
            ],

            'scopes.*.scope_id' => [
                'required',
                'integer',
            ],
        ];
    }
}
