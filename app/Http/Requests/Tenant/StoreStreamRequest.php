<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\Stream;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStreamRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Stream::class) ?? false;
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
                Rule::unique('streams', 'code'),
            ],
            'is_active' => ['boolean'],
        ];
    }
}