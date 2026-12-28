<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Curriculum;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCurriculumRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('curriculum')) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Curriculum $curriculum */
        $curriculum = $this->route('curriculum');

        return [
            'grading_system_id' => [
                'nullable',
                'integer',
                Rule::exists('grading_systems', 'id')->whereNull('deleted_at'),
            ],
            'name' => ['sometimes', 'string', 'max:120'],
            'code' => [
                'sometimes',
                'string',
                'max:50',
                Rule::unique('curricula', 'code')->ignore($curriculum->id),
            ],
            'description' => ['nullable', 'string', 'max:500'],
            'is_default' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}