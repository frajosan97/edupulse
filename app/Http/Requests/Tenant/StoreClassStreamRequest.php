<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\ClassStream;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreClassStreamRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', ClassStream::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'class_id' => [
                'required',
                'integer',
                Rule::exists('classes', 'id'),
            ],
            'stream_id' => [
                'required',
                'integer',
                Rule::exists('streams', 'id'),
                Rule::unique('class_streams', 'stream_id')
                    ->where('class_id', $this->input('class_id')),
            ],
            'capacity' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['boolean'],
        ];
    }
}