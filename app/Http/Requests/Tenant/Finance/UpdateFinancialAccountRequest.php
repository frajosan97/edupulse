<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Enums\Currency;
use App\Models\FinancialAccount;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateFinancialAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var FinancialAccount|null $account */
        $account = $this->route('financial_account');

        if (!$account instanceof FinancialAccount) {
            return false;
        }

        return $this->user()?->can('update', $account) ?? false;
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
            // Default flag is toggled exclusively via setDefault(), never
            // through update — prohibit it to prevent a second code path.
            'is_default' => ['prohibited'],
            'is_active' => ['sometimes', 'boolean'],
            'description' => ['nullable', 'string', 'max:1000'],
        ];
    }
}