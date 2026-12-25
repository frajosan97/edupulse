<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\ExpenseCategory;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreExpenseCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', ExpenseCategory::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'code' => [
                'nullable',
                'string',
                'max:100',
                Rule::unique('expense_categories', 'code')->whereNull('deleted_at'),
            ],
            'chart_account_id' => [
                'required',
                'integer',
                Rule::exists('chart_of_accounts', 'id')
                    ->whereNull('deleted_at')
                    ->where('account_type', 'expense'),
            ],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'code.unique' => 'That category code is already in use.',
            'chart_account_id.exists' => 'The selected chart account is not a valid expense account.',
        ];
    }
}