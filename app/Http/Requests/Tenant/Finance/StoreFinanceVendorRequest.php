<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\FinanceVendor;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreFinanceVendorRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', FinanceVendor::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'code' => [
                'nullable',
                'string',
                'max:100',
                Rule::unique('finance_vendors', 'code')->whereNull('deleted_at'),
            ],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'tax_number' => ['nullable', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'code.unique' => 'That vendor code is already in use.',
        ];
    }
}