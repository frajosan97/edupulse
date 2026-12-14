<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Stream;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStreamRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Stream|null $stream */
        $stream = $this->route('stream');

        return $stream !== null
            && ($this->user()?->can('update', $stream) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Stream $stream */
        $stream = $this->route('stream');

        return [
            'name' => ['sometimes', 'string', 'max:120'],
            'code' => [
                'sometimes',
                'string',
                'max:50',
                Rule::unique('streams', 'code')->ignore($stream->id),
            ],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}