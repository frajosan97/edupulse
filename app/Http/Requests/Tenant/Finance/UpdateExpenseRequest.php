<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\Expense;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateExpenseRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Expense|null $expense */
        $expense = $this->route('expense');

        if (!$expense instanceof Expense) {
            return false;
        }

        if (!in_array($expense->status, ['draft', 'pending'], true)) {
            return false;
        }

        return $this->user()?->can('update', $expense) ?? false;
    }

    public function rules(): array
    {
        return [
            'description' => ['required', 'string', 'max:500'],
            'reference_number' => ['nullable', 'string', 'max:100'],
            'expense_date' => ['nullable', 'date', 'before_or_equal:today'],
            'subtotal' => ['required', 'numeric', 'min:0'],
            'tax' => ['nullable', 'numeric', 'min:0'],
            'expense_category_id' => [
                'required',
                'integer',
                Rule::exists('expense_categories', 'id')->whereNull('deleted_at'),
            ],
            'vendor_id' => [
                'nullable',
                'integer',
                Rule::exists('finance_vendors', 'id')->whereNull('deleted_at'),
            ],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}