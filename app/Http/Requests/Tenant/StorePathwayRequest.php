<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Pathway;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePathwayRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Pathway::class) ?? false;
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
            'name' => ['required', 'string', 'max:120'],
            'code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('pathways', 'code')
                    ->where('curriculum_id', $this->input('curriculum_id')),
            ],
            'description' => ['nullable', 'string', 'max:500'],
            'is_active' => ['boolean'],
        ];
    }
}