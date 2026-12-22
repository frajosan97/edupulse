<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\ClassModel;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateClassModelRequest extends FormRequest
{
    /**
     * Determine whether the user is authorized to update the class.
     */
    public function authorize(): bool
    {
        /** @var ClassModel|null $class */
        $class = $this->route('class');

        return $class instanceof ClassModel
            && ($this->user()?->can('update', $class) ?? false);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'curriculum_id' => [
                'sometimes',
                'integer',
                Rule::exists('curricula', 'id'),
            ],
            'grading_system_id' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('grading_systems', 'id')
                    ->whereNull('deleted_at'),
            ],

            'name' => ['sometimes', 'string', 'max:120',],
            'level_order' => ['sometimes', 'integer', 'min:0',],
            'is_active' => ['sometimes', 'boolean',],
        ];
    }
}