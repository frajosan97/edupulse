<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\ClassModel;
use App\Models\Constituency;
use App\Models\Location;
use App\Models\Student;
use App\Models\User;
use App\Models\Ward;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreStudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('create', Student::class) ?? false;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'class_id' => $this->input('class_id') ?: null,
            'class_stream_id' => $this->input('class_stream_id') ?: null,
            'academic_year_id' => $this->input('academic_year_id') ?: null,
            'curriculum_id' => $this->input('curriculum_id') ?: null,
            'pathway_id' => $this->input('pathway_id') ?: null,
            'programme_id' => $this->input('programme_id') ?: null,
            'course_id' => $this->input('course_id') ?: null,

            // ── GEO: normalize empty strings to null so `nullable` works
            'county_id' => $this->input('county_id') ?: null,
            'constituency_id' => $this->input('constituency_id') ?: null,
            'ward_id' => $this->input('ward_id') ?: null,
            'location_id' => $this->input('location_id') ?: null,
        ]);
    }

    public function rules(): array
    {
        $level = $this->institutionLevel();
        $isSchool = in_array($level, [User::INSTITUTION_PRIMARY, User::INSTITUTION_SECONDARY], true);
        $isTertiary = in_array($level, [User::INSTITUTION_COLLEGE, User::INSTITUTION_UNIVERSITY], true);

        return [
            // User identity — email is generated server-side, so it is NOT accepted from the frontend
            'first_name' => ['required', 'string', 'max:100'],
            'middle_name' => ['nullable', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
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

            // ── GEO: optional geography
            'county_id' => ['nullable', 'integer', 'exists:counties,id'],
            'constituency_id' => ['nullable', 'integer', 'exists:constituencies,id'],
            'ward_id' => ['nullable', 'integer', 'exists:wards,id'],
            'location_id' => ['nullable', 'integer', 'exists:locations,id'],

            // ── SHARED: both school and tertiary enrolments require an academic year
            'academic_year_id' => ['required', 'integer', 'exists:academic_years,id'],

            // Class branch (primary / secondary)
            'class_id' => $isSchool
                ? ['required', 'integer', 'exists:classes,id']
                : ['prohibited'],
            'class_stream_id' => $isSchool
                ? ['nullable', 'integer', 'exists:class_streams,id']
                : ['prohibited'],
            'curriculum_id' => $isSchool
                ? ['nullable', 'integer', 'exists:curricula,id']
                : ['prohibited'],
            'pathway_id' => $isSchool
                ? ['nullable', 'integer', 'exists:pathways,id']
                : ['prohibited'],

            // Programme branch (college / university)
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

            // Guardians
            'guardians' => ['sometimes', 'array'],
            'guardians.*.id' => ['nullable', 'integer', 'exists:guardians,id'],
            'guardians.*.first_name' => ['required', 'string', 'max:100'],
            'guardians.*.middle_name' => ['nullable', 'string', 'max:100'],
            'guardians.*.last_name' => ['required', 'string', 'max:100'],
            'guardians.*.relationship' => ['required', 'string', 'max:50'],
            'guardians.*.phone' => ['required', 'string', 'max:30'],
            'guardians.*.alternative_phone' => ['nullable', 'string', 'max:30'],
            'guardians.*.email' => ['nullable', 'email', 'max:255'],
            'guardians.*.occupation' => ['nullable', 'string', 'max:100'],
            'guardians.*.residential_address' => ['nullable', 'string', 'max:255'],
            'guardians.*.is_primary_contact' => ['sometimes', 'boolean'],
            'guardians.*.is_emergency_contact' => ['sometimes', 'boolean'],
            'guardians.*.can_collect' => ['sometimes', 'boolean'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $this->validateGeographyCascade($validator);
            $this->validateGuardiansPrimary($validator);
            $this->validateSchoolCurriculumAndPathway($validator);
        });
    }

    /* ────────────────────────────────────────────────────────────────────
     | Geography cascade: County → Constituency → Ward → Location
     | ──────────────────────────────────────────────────────────────────── */

    private function validateGeographyCascade(Validator $validator): void
    {
        $countyId = $this->input('county_id');
        $constituencyId = $this->input('constituency_id');
        $wardId = $this->input('ward_id');
        $locationId = $this->input('location_id');

        if ($constituencyId !== null) {
            if ($countyId === null) {
                $validator->errors()->add(
                    'constituency_id',
                    'Select a county before choosing a constituency.',
                );
            } elseif (
                !Constituency::query()
                    ->whereKey($constituencyId)
                    ->where('county_id', $countyId)
                    ->exists()
            ) {
                $validator->errors()->add(
                    'constituency_id',
                    'The selected constituency does not belong to the chosen county.',
                );
            }
        }

        if ($wardId !== null) {
            if ($constituencyId === null) {
                $validator->errors()->add(
                    'ward_id',
                    'Select a constituency before choosing a ward.',
                );
            } elseif (
                !Ward::query()
                    ->whereKey($wardId)
                    ->where('constituency_id', $constituencyId)
                    ->exists()
            ) {
                $validator->errors()->add(
                    'ward_id',
                    'The selected ward does not belong to the chosen constituency.',
                );
            }
        }

        if ($locationId !== null) {
            if ($wardId === null) {
                $validator->errors()->add(
                    'location_id',
                    'Select a ward before choosing a location.',
                );
            } elseif (
                !Location::query()
                    ->whereKey($locationId)
                    ->where('ward_id', $wardId)
                    ->exists()
            ) {
                $validator->errors()->add(
                    'location_id',
                    'The selected location does not belong to the chosen ward.',
                );
            }
        }
    }

    /* ────────────────────────────────────────────────────────────────────
     | Guardians: only one primary contact
     | ──────────────────────────────────────────────────────────────────── */

    private function validateGuardiansPrimary(Validator $validator): void
    {
        $guardians = $this->input('guardians', []);

        if (!is_array($guardians)) {
            return;
        }

        $primaries = collect($guardians)
            ->filter(fn($g) => !empty($g['is_primary_contact']))
            ->count();

        if ($primaries > 1) {
            $validator->errors()->add(
                'guardians',
                'Only one guardian can be marked as the primary contact.',
            );
        }
    }

    /* ────────────────────────────────────────────────────────────────────
     | School-level: curriculum must match class; CBC requires a pathway
     | ──────────────────────────────────────────────────────────────────── */

    private function validateSchoolCurriculumAndPathway(Validator $validator): void
    {
        $level = $this->institutionLevel();

        if (!in_array($level, [User::INSTITUTION_PRIMARY, User::INSTITUTION_SECONDARY], true)) {
            return;
        }

        $classId = $this->input('class_id');

        if (!$classId) {
            return;
        }

        $class = ClassModel::query()
            ->with('curriculum:id,code')
            ->find($classId);

        if (!$class) {
            // `exists:classes,id` already covers this, but guard anyway.
            return;
        }

        $curriculumId = $this->input('curriculum_id');
        $pathwayId = $this->input('pathway_id');

        // Explicit curriculum on the request must match the class's curriculum.
        if (
            $curriculumId !== null
            && $class->curriculum_id !== null
            && (int) $curriculumId !== (int) $class->curriculum_id
        ) {
            $validator->errors()->add(
                'curriculum_id',
                'The selected curriculum does not match the selected class.',
            );
        }

        // CBC curricula require a pathway.
        $isCbc = strcasecmp((string) $class->curriculum?->code, 'CBC') === 0;

        if ($isCbc && $pathwayId === null) {
            $validator->errors()->add(
                'pathway_id',
                'A pathway is required for CBC classes.',
            );
        }
    }

    private function institutionLevel(): string
    {
        $tenant = function_exists('tenant') ? tenant() : null;

        return $tenant?->institution_type ?? User::INSTITUTION_SECONDARY;
    }
}