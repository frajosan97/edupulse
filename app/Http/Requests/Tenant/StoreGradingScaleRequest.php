<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\GradingScale;
use App\Models\GradingSystem;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreGradingScaleRequest extends FormRequest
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
        return $this->user()?->can('create', GradingScale::class) ?? false;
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
            // Still validated so a missing/garbage id fails cleanly,
            // but the controller overwrites it with the canonical value
            // before save.
            'grading_system_id' => [
                'required',
                'integer',
                Rule::exists('grading_systems', 'id')->whereNull('deleted_at'),
            ],
            'grade' => [
                'required',
                'string',
                'max:20',
                Rule::unique('grading_scales', 'grade')
                    ->where('grading_system_id', $systemId)
                    ->whereNull('deleted_at'),
            ],
            'grade_label' => ['nullable', 'string', 'max:120'],
            'minimum_score' => ['required', 'numeric', 'min:0', 'max:100'],
            'maximum_score' => ['required', 'numeric', 'gte:minimum_score', 'max:100'],
            'points' => ['nullable', 'numeric', 'min:0'],
            'description' => ['nullable', 'string', 'max:500'],
            'remark' => ['nullable', 'string', 'max:255'],
            'swahili_remark' => ['nullable', 'string', 'max:255'],
            'display_order' => ['nullable', 'integer', 'min:0'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'maximum_score.gte' => 'The maximum score must be greater than or equal to the minimum score.',
            'grade.unique' => 'A scale with this grade already exists in the selected grading system.',
        ];
    }
}