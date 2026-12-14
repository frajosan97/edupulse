<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\ClassModel;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreClassModelRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', ClassModel::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'curriculum_id' => [
                'required',
                'integer',
                Rule::exists('curricula', 'id'),
            ],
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
                Rule::unique('classes', 'code')->where('curriculum_id', $this->input('curriculum_id')),
            ],
            'level_order' => ['required', 'integer', 'min:0'],
            'is_active' => ['boolean'],
        ];
    }
}