<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant;

use App\Models\ClassStream;
use Illuminate\Foundation\Http\FormRequest;

class UpdateClassStreamRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var ClassStream|null $classStream */
        $classStream = $this->route('class_stream');

        return $classStream !== null
            && ($this->user()?->can('update', $classStream) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            // class_id and stream_id are immutable on update — the
            // pair is the record's identity.
            'capacity' => ['nullable', 'integer', 'min:1'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}