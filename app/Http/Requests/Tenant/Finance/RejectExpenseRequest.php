<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\Expense;
use Illuminate\Foundation\Http\FormRequest;

class RejectExpenseRequest extends FormRequest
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

        return $this->user()?->can('approve', $expense) ?? false;
    }

    public function rules(): array
    {
        return [
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}