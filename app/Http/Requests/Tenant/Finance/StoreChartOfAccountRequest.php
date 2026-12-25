<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\ChartOfAccount;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreChartOfAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', ChartOfAccount::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'parent_id' => [
                'nullable',
                'integer',
                Rule::exists('chart_of_accounts', 'id')->whereNull('deleted_at'),
            ],
            'account_code' => [
                'required',
                'string',
                'max:50',
                Rule::unique('chart_of_accounts', 'account_code')->whereNull('deleted_at'),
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
            'account_code.unique' => 'That account code is already in use.',
            'parent_id.exists' => 'The selected parent account does not exist.',
        ];
    }
}