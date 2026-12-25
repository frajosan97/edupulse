<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Enums\Currency;
use App\Models\FeeInvoice;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreFeeInvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', FeeInvoice::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'student_id' => [
                'required',
                'integer',
                Rule::exists('students', 'id')->whereNull('deleted_at'),
            ],
            'fee_structure_id' => [
                'required',
                'integer',
                Rule::exists('fee_structures', 'id')->whereNull('deleted_at'),
            ],
            'academic_year_id' => [
                'nullable',
                'integer',
                Rule::exists('academic_years', 'id')->whereNull('deleted_at'),
            ],
            'academic_period_id' => [
                'nullable',
                'integer',
                Rule::exists('academic_periods', 'id')->whereNull('deleted_at'),
            ],
            'invoice_date' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date', 'after_or_equal:invoice_date'],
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