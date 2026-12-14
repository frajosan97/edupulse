<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\GradingScale;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateGradingScaleRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var GradingScale|null $scale */
        $scale = $this->route('grading_scale');

        return $scale !== null
            && ($this->user()?->can('update', $scale) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var GradingScale $scale */
        $scale = $this->route('grading_scale');

        // The parent system is immutable on update. Uniqueness is
        // checked against the *existing* system, not user input.
        return [
            'grade' => [
                'sometimes',
                'string',
                'max:20',
                Rule::unique('grading_scales', 'grade')
                    ->where('grading_system_id', $scale->grading_system_id)
                    ->whereNull('deleted_at')
                    ->ignore($scale->id),
            ],
            'grade_label' => ['nullable', 'string', 'max:120'],
            'minimum_score' => ['sometimes', 'numeric', 'min:0', 'max:100'],
            'maximum_score' => ['sometimes', 'numeric', 'gte:minimum_score', 'max:100'],
            'points' => ['nullable', 'numeric', 'min:0'],
            'description' => ['nullable', 'string', 'max:500'],
            'remark' => ['nullable', 'string', 'max:255'],
            'swahili_remark' => ['nullable', 'string', 'max:255'],
            'display_order' => ['sometimes', 'integer', 'min:0'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'maximum_score.gte' => 'The maximum score must be greater than or equal to the minimum score.',
            'grade.unique' => 'A scale with this grade already exists in this grading system.',
        ];
    }
}