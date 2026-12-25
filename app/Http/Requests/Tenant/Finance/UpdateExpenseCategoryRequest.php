<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\ExpenseCategory;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateExpenseCategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var ExpenseCategory|null $category */
        $category = $this->route('expense_category');

        if (!$category instanceof ExpenseCategory) {
            return false;
        }

        return $this->user()?->can('update', $category) ?? false;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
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
}