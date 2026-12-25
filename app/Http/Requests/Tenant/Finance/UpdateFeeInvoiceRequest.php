<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Enums\Currency;
use App\Models\FeeInvoice;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateFeeInvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var FeeInvoice|null $invoice */
        $invoice = $this->route('fee_invoice');

        if (!$invoice instanceof FeeInvoice) {
            return false;
        }

        if ($invoice->status !== 'draft') {
            return false;
        }

        return $this->user()?->can('update', $invoice) ?? false;
    }

    public function rules(): array
    {
        return [
            'invoice_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date'],
            'currency' => ['sometimes', Rule::enum(Currency::class)],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'tax' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'items' => ['sometimes', 'array'],
            'items.*.fee_structure_item_id' => [
                'nullable',
                'integer',
                Rule::exists('fee_structure_items', 'id')->whereNull('deleted_at'),
            ],
            'items.*.fee_category_id' => [
                'nullable',
                'integer',
                Rule::exists('fee_categories', 'id')->whereNull('deleted_at'),
            ],
            'items.*.description' => ['required', 'string', 'max:500'],
            'items.*.quantity' => ['nullable', 'numeric', 'min:0'],
            'items.*.unit_price' => ['nullable', 'numeric', 'min:0'],
            'items.*.discount' => ['nullable', 'numeric', 'min:0'],
            'items.*.tax' => ['nullable', 'numeric', 'min:0'],
        ];
    }
}