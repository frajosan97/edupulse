<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\JournalEntry;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateJournalEntryRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var JournalEntry $entry */
        $entry = $this->route('journal_entry');

        return $this->user()->can('update', $entry);
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'academic_year_id' => ['nullable', 'integer', 'exists:academic_years,id'],
            'academic_period_id' => ['nullable', 'integer', 'exists:academic_periods,id'],
            'entry_date' => ['required', 'date'],
            'description' => ['required', 'string', 'max:500'],
            'source_type' => ['nullable', 'string', 'max:100', Rule::in(['manual', 'invoice', 'payment', 'expense', 'refund', 'credit'])],
            'source_id' => ['nullable', 'integer'],
            'remarks' => ['nullable', 'string', 'max:1000'],

            'lines' => ['sometimes', 'array', 'min:2'],
            'lines.*.chart_account_id' => ['required', 'integer', 'exists:chart_of_accounts,id'],
            'lines.*.description' => ['nullable', 'string', 'max:500'],
            'lines.*.debit' => ['nullable', 'numeric', 'min:0'],
            'lines.*.credit' => ['nullable', 'numeric', 'min:0'],
            'lines.*.line_order' => ['nullable', 'integer', 'min:0'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return [
            'lines.min' => 'A journal entry must have at least two lines.',
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator): void {
            if (!$this->has('lines')) {
                return;
            }

            $lines = $this->input('lines', []);
            $totalDebit = 0.0;
            $totalCredit = 0.0;

            foreach ($lines as $index => $line) {
                $debit = (float) ($line['debit'] ?? 0);
                $credit = (float) ($line['credit'] ?? 0);

                if ($debit == 0.0 && $credit == 0.0) {
                    $validator->errors()->add(
                        "lines.{$index}.debit",
                        'Each line must have either a debit or a credit amount.'
                    );
                }

                if ($debit > 0 && $credit > 0) {
                    $validator->errors()->add(
                        "lines.{$index}.debit",
                        'A line cannot have both debit and credit amounts.'
                    );
                }

                $totalDebit += $debit;
                $totalCredit += $credit;
            }

            if (round($totalDebit, 2) !== round($totalCredit, 2)) {
                $validator->errors()->add(
                    'lines',
                    'Total debit must equal total credit.'
                );
            }
        });
    }
}