<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Enums\Currency;
use App\Models\FeeStructure;
use App\Services\Tenant\Finance\FeeStructureService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateFeeStructureRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var FeeStructure|null $structure */
        $structure = $this->route('fee_structure');

        if (!$structure instanceof FeeStructure) {
            return false;
        }

        return $this->user()?->can('update', $structure) ?? false;
    }

    public function rules(FeeStructureService $service): array
    {
        /** @var FeeStructure $structure */
        $structure = $this->route('fee_structure');

        $isSchool = $service->isSchoolLevel();
        $isTertiary = $service->isTertiaryLevel();

        $rules = [
            'academic_year_id' => [
                'required',
                'integer',
                Rule::exists('academic_years', 'id')->whereNull('deleted_at'),
            ],
            'academic_period_id' => [
                'nullable',
                'integer',
                Rule::exists('academic_periods', 'id')->whereNull('deleted_at'),
            ],
            'name' => ['required', 'string', 'max:255'],
            'code' => [
                'required',
                'string',
                'max:100',
                Rule::unique('fee_structures', 'code')
                    ->whereNull('deleted_at')
                    ->ignore($structure->id),
            ],
            'currency' => ['required', Rule::enum(Currency::class)],
            'status' => ['sometimes', 'string', 'in:draft,active,inactive'],
            'description' => ['nullable', 'string', 'max:1000'],

            // Items are optional on update — omitting them preserves existing
            'items' => ['sometimes', 'array', 'min:1'],
            'items.*.fee_category_id' => [
                'nullable',
                'integer',
                Rule::exists('fee_categories', 'id')->whereNull('deleted_at'),
            ],
            'items.*.description' => ['required', 'string', 'max:500'],
            'items.*.billing_basis' => [
                'required',
                'string',
                'in:fixed,per_student,per_unit,per_credit_hour',
            ],
            'items.*.amount' => ['required', 'numeric', 'min:0'],
            'items.*.is_mandatory' => ['sometimes', 'boolean'],
            'items.*.display_order' => ['nullable', 'integer', 'min:0'],
        ];

        if ($isSchool) {
            $rules['class_id'] = [
                'required',
                'integer',
                Rule::exists('classes', 'id')->whereNull('deleted_at'),
            ];
            $rules['class_stream_id'] = [
                'nullable',
                'integer',
                Rule::exists('class_streams', 'id')->whereNull('deleted_at'),
            ];
        }

        if ($isTertiary) {
            $rules['programme_id'] = [
                'required',
                'integer',
                Rule::exists('programmes', 'id')->whereNull('deleted_at'),
            ];
            $rules['course_id'] = [
                'nullable',
                'integer',
                Rule::exists('courses', 'id')->whereNull('deleted_at'),
            ];
        }

        return $rules;
    }
}