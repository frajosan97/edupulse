<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BulkFeeInvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Per-action check: caller uses the same ability name as the route.
        $ability = match (true) {
            $this->routeIs('*.bulk-issue') => 'create',
            $this->routeIs('*.bulk-cancel') => 'cancel',
            $this->routeIs('*.bulk-destroy') => 'delete',
            default => 'update',
        };

        return $this->user()?->can($ability, \App\Models\FeeInvoice::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => [
                'integer',
                Rule::exists('fee_invoices', 'id'),
            ],
        ];
    }
}