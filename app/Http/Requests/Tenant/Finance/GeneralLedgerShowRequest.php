<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use Illuminate\Foundation\Http\FormRequest;

class GeneralLedgerShowRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('viewLedger', \App\Models\ChartOfAccount::class);
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
        ];
    }
}