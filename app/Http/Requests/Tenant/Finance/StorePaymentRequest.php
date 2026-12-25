<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\Payment;
use App\Models\PaymentMethod;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Payment::class) ?? false;
    }

    public function rules(): array
    {
        $methodId = (int) $this->input('payment_method_id');
        $method = $methodId > 0 ? PaymentMethod::query()->find($methodId) : null;
        $isMpesa = $method && str_starts_with(strtolower((string) $method->type), 'mpesa');
        $stk = $this->boolean('use_stk_push');

        return [
            'student_id' => [
                'required',
                'integer',
                Rule::exists('students', 'id')->whereNull('deleted_at'),
            ],
            'financial_account_id' => [
                'required',
                'integer',
                Rule::exists('financial_accounts', 'id')
                    ->whereNull('deleted_at')
                    ->where('is_active', true),
            ],
            'payment_method_id' => [
                'required',
                'integer',
                Rule::exists('payment_methods', 'id')->where('is_active', true),
            ],
            'reference_number' => ['nullable', 'string', 'max:255'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'paid_at' => [
                $stk ? 'nullable' : 'required',
                'date',
                'before_or_equal:now',
            ],
            'notes' => ['nullable', 'string', 'max:1000'],

            // Method-specific convenience fields
            'phone' => [
                $isMpesa ? 'required' : 'nullable',
                'string',
                'max:50',
            ],
            'branch' => ['nullable', 'string', 'max:255'],
            'account_number' => ['nullable', 'string', 'max:255'],
            'cheque_number' => ['nullable', 'string', 'max:100'],

            // STK push (M-Pesa only)
            'use_stk_push' => ['sometimes', 'boolean'],

            // Allocation
            'allocation_mode' => ['nullable', 'string', 'in:auto,manual'],
            'allocations' => ['nullable', 'array'],
            'allocations.*.fee_invoice_id' => [
                'required_with:allocations',
                'integer',
                Rule::exists('fee_invoices', 'id')->whereNull('deleted_at'),
            ],
            'allocations.*.amount' => [
                'required_with:allocations',
                'numeric',
                'min:0.01',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'phone.required' => 'A phone number is required for M-Pesa payments.',
            'payment_method_id.exists' => 'The selected payment method is invalid or inactive.',
            'financial_account_id.exists' => 'The selected financial account is invalid or inactive.',
            'paid_at.before_or_equal' => 'The payment date cannot be in the future.',
        ];
    }
}