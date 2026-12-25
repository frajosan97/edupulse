<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\Payment;
use Illuminate\Foundation\Http\FormRequest;

class UpdatePaymentRequest extends FormRequest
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
            'reference_number' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}