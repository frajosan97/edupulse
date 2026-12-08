<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Enums\DivisionLevel;
use App\Models\SchoolProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateDepartmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('department'));
    }

    public function rules(): array
    {
        $department = $this->route('department');
        $level = SchoolProfile::highestLevel();

        $facultyRequired = $level === DivisionLevel::Faculty;
        $schoolRequired = in_array($level, [DivisionLevel::Faculty, DivisionLevel::School], true);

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
                Rule::unique('departments', 'code')
                    ->ignore($department?->id)
                    ->whereNull('deleted_at'),
            ],
            'description' => ['nullable', 'string', 'max:2000'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'is_active' => ['boolean'],
        ];
    }
}