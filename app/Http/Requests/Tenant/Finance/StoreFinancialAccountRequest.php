<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Enums\Currency;
use App\Models\FinancialAccount;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreFinancialAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', FinancialAccount::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'chart_account_id' => [
                'required',
                'integer',
                Rule::exists('chart_of_accounts', 'id')->whereNull('deleted_at'),
            ],
            'name' => ['required', 'string', 'max:255'],
            'account_type' => ['required', 'string', 'in:cash,bank,mobile_money'],
            'provider' => ['nullable', 'string', 'max:255'],
            'account_number' => ['nullable', 'string', 'max:100'],
            'branch' => ['nullable', 'string', 'max:255'],
            'currency' => ['required', Rule::enum(Currency::class)],
            'is_default' => ['sometimes', 'boolean'],
            'is_active' => ['sometimes', 'boolean'],
            'description' => ['nullable', 'string', 'max:1000'],
        ];
    }
}