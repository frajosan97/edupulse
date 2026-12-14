<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\GradingClassification;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateGradingClassificationRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var GradingClassification|null $classification */
        $classification = $this->route('grading_classification');

        return $classification !== null
            && ($this->user()?->can('update', $classification) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var GradingClassification $classification */
        $classification = $this->route('grading_classification');

        return [
            'name' => [
                'sometimes',
                'string',
                'max:120',
                Rule::unique('grading_classifications', 'name')
                    ->where('grading_system_id', $classification->grading_system_id)
                    ->whereNull('deleted_at')
                    ->ignore($classification->id),
            ],
            'minimum_value' => ['sometimes', 'numeric'],
            'maximum_value' => ['sometimes', 'numeric', 'gte:minimum_value'],
            'description' => ['nullable', 'string', 'max:500'],
            'display_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'maximum_value.gte' => 'The maximum value must be greater than or equal to the minimum value.',
            'name.unique' => 'A classification with this name already exists in this grading system.',
        ];
    }
}