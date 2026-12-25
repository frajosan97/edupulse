<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\FeeInvoice;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GenerateFeeInvoicesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', FeeInvoice::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'mode' => ['required', 'in:all,programme,class,student'],
            'student_ids' => ['nullable', 'array'],
            'student_ids.*' => [
                'integer',
                Rule::exists('students', 'id')->whereNull('deleted_at'),
            ],
            'programme_ids' => ['nullable', 'array'],
            'programme_ids.*' => [
                'integer',
                Rule::exists('programmes', 'id')->whereNull('deleted_at'),
            ],
            'class_ids' => ['nullable', 'array'],
            'class_ids.*' => [
                'integer',
                Rule::exists('classes', 'id')->whereNull('deleted_at'),
            ],
            'academic_year_id' => [
                'nullable',
                'integer',
                Rule::exists('academic_years', 'id')->whereNull('deleted_at'),
            ],
            'academic_period_id' => [
                'nullable',
                'integer',
                Rule::exists('academic_periods', 'id')->whereNull('deleted_at'),
            ],
            'invoice_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date', 'after_or_equal:invoice_date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}