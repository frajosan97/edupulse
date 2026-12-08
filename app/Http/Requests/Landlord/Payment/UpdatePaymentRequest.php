<?php

declare(strict_types=1);

namespace App\Http\Requests\Landlord\Payment;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => [
                'sometimes',
                'string',
                Rule::in(['pending', 'completed', 'failed', 'refunded']),
            ],
            'payment_details' => ['sometimes', 'array'],
            'notes' => ['sometimes', 'nullable', 'string'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            $payment = $this->route('payment');

            if (!$payment || !$this->has('payment_details')) {
                return;
            }

            $method = $payment->paymentMethod;

            if (!$method) {
                return;
            }

            // Reuse the schema validation from StorePaymentRequest.
            (new StorePaymentRequest())->validateDetailsAgainstConfig(
                $validator,
                $method->config['fields'] ?? [],
                (array) $this->input('payment_details', []),
            );
        });
    }
}