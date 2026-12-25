<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Enums\Currency;
use App\Models\Refund;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRefundRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Refund::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'student_credit_id' => [
                'required',
                'integer',
                Rule::exists('student_credits', 'id')->whereNull('deleted_at'),
            ],
            'financial_account_id' => [
                'required',
                'integer',
                Rule::exists('financial_accounts', 'id')
                    ->whereNull('deleted_at')
                    ->where('is_active', true),
            ],
            'refund_method' => [
                'required',
                'string',
                'in:cash,bank_transfer,cheque,mpesa,card,other',
            ],
            'reference_number' => ['nullable', 'string', 'max:150'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'currency' => ['sometimes', Rule::enum(Currency::class)],
            'reason' => ['required', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'student_credit_id.exists' => 'The selected credit does not exist.',
            'financial_account_id.exists' => 'The selected financial account is invalid or inactive.',
        ];
    }
}