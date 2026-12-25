<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\StudentCredit;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ApplyStudentCreditRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var StudentCredit|null $credit */
        $credit = $this->route('student_credit');

        if (!$credit instanceof StudentCredit) {
            return false;
        }

        if ($credit->status === 'cancelled') {
            return false;
        }

        if ((float) $credit->balance <= 0) {
            return false;
        }

        return $this->user()?->can('apply', $credit) ?? false;
    }

    public function rules(): array
    {
        /** @var StudentCredit $credit */
        $credit = $this->route('student_credit');

        return [
            'fee_invoice_id' => [
                'required',
                'integer',
                Rule::exists('fee_invoices', 'id')
                    ->whereNull('deleted_at')
                    ->where('student_id', $credit->student_id),
            ],
            'amount' => [
                'required',
                'numeric',
                'min:0.01',
                'max:' . (float) $credit->balance,
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'fee_invoice_id.exists' => 'The selected invoice does not belong to this student.',
            'amount.max' => 'The amount exceeds the available credit balance.',
        ];
    }
}