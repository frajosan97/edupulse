<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Curriculum;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCurriculumRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Curriculum::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'grading_system_id' => [
                'nullable',
                'integer',
                Rule::exists('grading_systems', 'id')->whereNull('deleted_at'),
            ],
            'name' => ['required', 'string', 'max:120'],
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('curricula', 'code'),
            ],
            'description' => ['nullable', 'string', 'max:500'],
            'is_default' => ['boolean'],
            'is_active' => ['boolean'],
        ];
    }
}