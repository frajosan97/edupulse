<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Enums\Currency;
use App\Models\StudentCredit;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStudentCreditRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', StudentCredit::class) ?? false;
    }

    public function rules(): array
    {
        return [
            'student_id' => [
                'required',
                'integer',
                Rule::exists('students', 'id')->whereNull('deleted_at'),
            ],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'currency' => ['sometimes', Rule::enum(Currency::class)],
            'source_type' => [
                'sometimes',
                'string',
                'in:manual,payment,overpayment,adjustment',
            ],
            'source_id' => ['nullable', 'integer'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}