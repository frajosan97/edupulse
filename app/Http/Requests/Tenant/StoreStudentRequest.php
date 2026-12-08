<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', User::class);
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'class_id' => $this->input('class_id') ?: null,
            'class_stream_id' => $this->input('class_stream_id') ?: null,
            'programme_id' => $this->input('programme_id') ?: null,
            'course_id' => $this->input('course_id') ?: null,
        ]);
    }

    public function rules(): array
    {
        $level = $this->institutionLevel();
        $isSchool = in_array($level, [User::INSTITUTION_PRIMARY, User::INSTITUTION_SECONDARY], true);
        $isTertiary = in_array($level, [User::INSTITUTION_COLLEGE, User::INSTITUTION_UNIVERSITY], true);

        return [
            // User identity
            'first_name' => ['required', 'string', 'max:100'],
            'middle_name' => ['nullable', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'gender' => ['nullable', Rule::in(User::GENDERS)],

            // Student profile
            'admission_number' => ['required', 'string', 'max:50', 'unique:students,admission_number'],
            'admission_date' => ['nullable', 'date'],
            'date_of_birth' => ['nullable', 'date', 'before:today'],
            'nationality' => ['nullable', 'string', 'max:100'],
            'citizenship' => ['nullable', 'string', 'max:100'],
            'residential_address' => ['nullable', 'string', 'max:255'],
            'student_status' => ['required', Rule::in(['active', 'inactive', 'graduated', 'transferred', 'withdrawn'])],

            // Class branch (primary / secondary)
            'class_id' => $isSchool
                ? ['required', 'integer', 'exists:classes,id']
                : ['prohibited'],
            'class_stream_id' => $isSchool
                ? ['nullable', 'integer', 'exists:class_streams,id']
                : ['prohibited'],

            // Programme branch (college / university)
            'academic_year_id' => $isTertiary
                ? ['required', 'integer', 'exists:academic_years,id']
                : ['prohibited'],
            'programme_id' => $isTertiary
                ? ['required', 'integer', 'exists:programmes,id']
                : ['prohibited'],
            'course_id' => $isTertiary
                ? ['nullable', 'integer', 'exists:courses,id']
                : ['prohibited'],

            // Optional selections
            'subject_ids' => ['sometimes', 'array'],
            'subject_ids.*' => ['integer', 'exists:subjects,id'],
            'unit_ids' => ['sometimes', 'array'],
            'unit_ids.*' => ['integer', 'exists:units,id'],
        ];
    }

    private function institutionLevel(): string
    {
        $tenant = function_exists('tenant') ? tenant() : null;

        return $tenant?->institution_type ?? User::INSTITUTION_SECONDARY;
    }
}