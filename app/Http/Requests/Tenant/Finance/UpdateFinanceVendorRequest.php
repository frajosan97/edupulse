<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\FinanceVendor;
use Illuminate\Foundation\Http\FormRequest;

class UpdateFinanceVendorRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var FinanceVendor|null $vendor */
        $vendor = $this->route('vendor');

        if (!$vendor instanceof FinanceVendor) {
            return false;
        }

        return $this->user()?->can('update', $vendor) ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'tax_number' => ['nullable', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}