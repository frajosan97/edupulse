<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Pathway;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePathwayRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Pathway|null $pathway */
        $pathway = $this->route('pathway');

        return $pathway !== null
            && ($this->user()?->can('update', $pathway) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Pathway $pathway */
        $pathway = $this->route('pathway');

        $curriculumId = $this->input('curriculum_id', $pathway->curriculum_id);

        return [
            'curriculum_id' => [
                'sometimes',
                'integer',
                Rule::exists('curricula', 'id'),
            ],
            'name' => ['sometimes', 'string', 'max:120'],
            'code' => [
                'sometimes',
                'string',
                'max:50',
                Rule::unique('pathways', 'code')
                    ->where('curriculum_id', $curriculumId)
                    ->ignore($pathway->id),
            ],
            'description' => ['nullable', 'string', 'max:500'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}