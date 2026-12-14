<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\GradingClassification;
use App\Models\GradingSystem;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreGradingClassificationRequest extends FormRequest
{
    public function gradingSystem(): GradingSystem
    {
        $systemId = $this->input('grading_system_id')
            ?? $this->route('grading_system')
            ?? $this->route('grading_system_id');

        return GradingSystem::query()->findOrFail($systemId);
    }

    public function authorize(): bool
    {
        return $this->user()?->can('create', GradingClassification::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $systemId = $this->input('grading_system_id')
            ?? $this->route('grading_system')
            ?? $this->route('grading_system_id');

        return [
            'grading_system_id' => [
                'required',
                'integer',
                Rule::exists('grading_systems', 'id')->whereNull('deleted_at'),
            ],
            'name' => [
                'required',
                'string',
                'max:120',
                Rule::unique('grading_classifications', 'name')
                    ->where('grading_system_id', $systemId)
                    ->whereNull('deleted_at'),
            ],
            'minimum_value' => ['required', 'numeric'],
            'maximum_value' => ['required', 'numeric', 'gte:minimum_value'],
            'description' => ['nullable', 'string', 'max:500'],
            'display_order' => ['nullable', 'integer', 'min:0'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'maximum_value.gte' => 'The maximum value must be greater than or equal to the minimum value.',
            'name.unique' => 'A classification with this name already exists in the selected grading system.',
        ];
    }
}