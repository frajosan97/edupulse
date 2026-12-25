<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\FeeCategory;
use Illuminate\Foundation\Http\FormRequest;

class UpdateFeeCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var FeeCategory|null $category */
        $category = $this->route('fee_category');

        if (!$category instanceof FeeCategory) {
            return false;
        }

        return $this->user()?->can('update', $category) ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}