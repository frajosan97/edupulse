<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\ChartOfAccount;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateChartOfAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var ChartOfAccount $account */
        $account = $this->route('chart_of_account');

        if (!$account instanceof ChartOfAccount) {
            return false;
        }

        if ($account->is_system_account) {
            return false;
        }

        return $this->user()?->can('update', $account) ?? false;
    }

    public function rules(): array
    {
        /** @var ChartOfAccount $account */
        $account = $this->route('chart_of_account');

        return [
            'parent_id' => [
                'nullable',
                'integer',
                Rule::exists('chart_of_accounts', 'id')->whereNull('deleted_at'),
                Rule::notIn([$account->id]), // can't be its own parent
            ],
            'name' => ['required', 'string', 'max:255'],
            'account_type' => ['required', 'string', 'in:asset,liability,equity,income,expense'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'parent_id.not_in' => 'An account cannot be its own parent.',
        ];
    }
}