<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use Illuminate\Foundation\Http\FormRequest;

class RegisterStudentUnitRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'academic_period_id' => ['required', 'integer', 'exists:academic_periods,id'],
            'unit_ids' => ['required_without:unit_id', 'array', 'min:1'],
            'unit_ids.*' => ['integer', 'distinct', 'exists:units,id'],
            'unit_id' => ['required_without:unit_ids', 'integer', 'exists:units,id'],
        ];
    }

    /**
     * Normalise to a flat array of unit ids regardless of payload shape.
     *
     * @return array<int,int>
     */
    public function unitIds(): array
    {
        if ($this->filled('unit_ids')) {
            return array_values(array_unique(
                array_map('intval', (array) $this->input('unit_ids'))
            ));
        }

        return [(int) $this->input('unit_id')];
    }
}