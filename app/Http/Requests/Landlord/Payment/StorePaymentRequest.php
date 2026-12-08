<?php

declare(strict_types=1);

namespace App\Http\Requests\Landlord\Payment;

use App\Models\Landlord\PaymentMethod;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StorePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'invoice_id' => [
                'required',
                'integer',
                Rule::exists('invoices', 'id'),
            ],

            'payment_method_id' => [
                'nullable',
                'integer',
                Rule::exists('payment_methods', 'id')->where(
                    fn($query) => $query->where('is_active', true)
                ),
            ],

            'amount' => ['required', 'numeric', 'gt:0'],
            'payment_date' => ['required', 'date'],

            'payment_details' => ['nullable', 'array'],
            'notes' => ['nullable', 'string'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $methodId = $this->input('payment_method_id');

            if (!$methodId) {
                return;
            }

            $method = PaymentMethod::find($methodId);

            if (!$method) {
                return;
            }

            $this->validateDetailsAgainstConfig(
                $validator,
                $method->config['fields'] ?? [],
                (array) $this->input('payment_details', []),
            );
        });
    }

    /**
     * @param  array<int, array{key:string,label?:string,type?:string,required?:bool}>  $fields
     * @param  array<string, mixed>  $details
     */
    public function validateDetailsAgainstConfig(
        Validator $validator,
        array $fields,
        array $details,
    ): void {
        $schemaKeys = array_column($fields, 'key');

        // Reject unknown keys — prevents silent drift.
        foreach (array_diff(array_keys($details), $schemaKeys) as $unknown) {
            $validator->errors()->add(
                "payment_details.{$unknown}",
                "The {$unknown} field is not valid for this payment method.",
            );
        }

        foreach ($fields as $field) {
            $key = $field['key'];
            $value = $details[$key] ?? null;
            $isRequired = (bool) ($field['required'] ?? false);

            if ($isRequired && ($value === null || $value === '')) {
                $validator->errors()->add(
                    "payment_details.{$key}",
                    ($field['label'] ?? $key) . ' is required.',
                );

                continue;
            }

            if ($value === null || $value === '') {
                continue;
            }

            $type = $field['type'] ?? 'string';

            $valid = match ($type) {
                'string' => is_string($value),
                'number', 'numeric' => is_numeric($value),
                'integer' => filter_var($value, FILTER_VALIDATE_INT) !== false,
                'email' => filter_var($value, FILTER_VALIDATE_EMAIL) !== false,
                'date' => strtotime((string) $value) !== false,
                default => true,
            };

            if (!$valid) {
                $validator->errors()->add(
                    "payment_details.{$key}",
                    ($field['label'] ?? $key) . " must be a valid {$type}.",
                );
            }
        }
    }
}