<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\Payment;
use Illuminate\Foundation\Http\FormRequest;

class ReversePaymentRequest extends FormRequest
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

        return $this->user()?->can('reverse', $payment) ?? false;
    }

    public function rules(): array
    {
        return [
            'reason' => ['nullable', 'string', 'max:500'],
        ];
    }
}