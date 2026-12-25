<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\Payment;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AllocatePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Payment|null $payment */
        $payment = $this->route('payment');

        if (!$payment instanceof Payment) {
            return false;
        }

        if ($payment->status !== Payment::STATUS_COMPLETED) {
            return false;
        }

        return $this->user()?->can('update', $payment) ?? false;
    }

    public function rules(): array
    {
        return [
            'fee_invoice_id' => [
                'required',
                'integer',
                Rule::exists('fee_invoices', 'id')->whereNull('deleted_at'),
            ],
            'amount' => ['required', 'numeric', 'min:0.01'],
        ];
    }
}