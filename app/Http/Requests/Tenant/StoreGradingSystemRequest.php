<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\GradingSystem;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreGradingSystemRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', GradingSystem::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('grading_systems', 'code')->whereNull('deleted_at'),
            ],
            'type' => ['required', 'string', Rule::in(GradingSystem::TYPES)],
            'description' => ['nullable', 'string', 'max:500'],
            'is_default' => ['boolean'],
            'is_active' => ['boolean'],
        ];
    }
}