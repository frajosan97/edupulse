<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\AcademicPeriod;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAcademicPeriodRequest extends FormRequest
{
    public function authorize(): bool
    {
        $academicPeriod = $this->route('academicPeriod');

        return $academicPeriod instanceof AcademicPeriod
            && ($this->user()?->can('update', $academicPeriod) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'academic_year_id' => [
                'required',
                'integer',
                Rule::exists('academic_years', 'id')
                    ->whereNull('deleted_at'),
            ],

            'name' => [
                'required',
                'string',
                'max:255',
            ],

            'period_type' => [
                'required',
                Rule::in(AcademicPeriod::PERIOD_TYPES),
            ],

            'sequence' => [
                'required',
                'integer',
                'min:1',
            ],

            'start_date' => [
                'required',
                'date',
            ],

            'end_date' => [
                'required',
                'date',
                'after_or_equal:start_date',
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'academic_year_id' => 'academic year',
            'period_type' => 'period type',
            'start_date' => 'start date',
            'end_date' => 'end date',
        ];
    }
}
