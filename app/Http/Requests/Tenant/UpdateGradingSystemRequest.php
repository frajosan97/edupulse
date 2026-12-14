<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\GradingSystem;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateGradingSystemRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var GradingSystem|null $system */
        $system = $this->route('grading_system');

        return $system !== null
            && ($this->user()?->can('update', $system) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var GradingSystem $system */
        $system = $this->route('grading_system');

        return [
            'name' => ['sometimes', 'string', 'max:120'],
            'code' => [
                'sometimes',
                'string',
                'max:50',
                Rule::unique('grading_systems', 'code')
                    ->whereNull('deleted_at')
                    ->ignore($system->id),
            ],
            'type' => ['sometimes', 'string', Rule::in(GradingSystem::TYPES)],
            'description' => ['nullable', 'string', 'max:500'],
            'is_default' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}