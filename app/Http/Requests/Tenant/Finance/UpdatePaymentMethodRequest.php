<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Support\PaymentMethodSchema;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdatePaymentMethodRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('paymentMethod'));
    }

    public function rules(): array
    {
        $method = $this->route('paymentMethod');
        $type = (string) $this->input('type', $method->type);
        $schema = PaymentMethodSchema::for($type);

        $rules = [
            'type' => ['required', 'string', Rule::in(PaymentMethodSchema::types())],
            'name' => ['required', 'string', 'max:100'],
            'is_active' => ['boolean'],
            'is_default' => ['boolean'],
            'instructions' => ['nullable', 'string', 'max:2000'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            'credentials' => ['required', 'array'],
        ];

        foreach ($schema['keys'] as $key => $meta) {
            $field = "credentials.{$key}";
            $rules[$field] = $meta['required']
                ? ['required', 'string', 'max:500']
                : ['nullable', 'string', 'max:500'];

            if (!empty($meta['options'])) {
                $rules[$field][] = Rule::in($meta['options']);
            }
        }

        return $rules;
    }
}