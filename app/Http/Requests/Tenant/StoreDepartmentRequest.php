<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Enums\DivisionLevel;
use App\Models\SchoolProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDepartmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', \App\Models\Department::class);
    }

    public function rules(): array
    {
        $level = SchoolProfile::highestLevel();

        $facultyRequired = $level === DivisionLevel::Faculty;
        $schoolRequired = in_array($level, [DivisionLevel::Faculty, DivisionLevel::School], true);

        // If both are present, at least one parent is required.
        $needsParent = in_array($level, [DivisionLevel::Faculty, DivisionLevel::School], true);

        return [
            'faculty_id' => [
                $facultyRequired ? 'required' : 'nullable',
                'integer',
                Rule::exists('faculties', 'id')->whereNull('deleted_at'),
            ],
            'school_id' => [
                $schoolRequired ? 'required' : 'nullable',
                'integer',
                Rule::exists('schools', 'id')->whereNull('deleted_at'),
            ],
            'name' => ['required', 'string', 'max:255'],
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('departments', 'code')->whereNull('deleted_at'),
            ],
            'description' => ['nullable', 'string', 'max:2000'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'is_active' => ['boolean'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            // If the institution's highest level is school, faculty_id is not needed.
            // If it's faculty, faculty_id is required (covered by rules above).
            // Both present: at least one must be set (already enforced by `required` on school).
        });
    }
}