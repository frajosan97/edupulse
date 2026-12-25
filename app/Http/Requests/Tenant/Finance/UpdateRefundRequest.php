<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\Refund;
use Illuminate\Foundation\Http\FormRequest;

class UpdateRefundRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Refund|null $refund */
        $refund = $this->route('refund');

        if (!$refund instanceof Refund) {
            return false;
        }

        if ($refund->status !== 'pending') {
            return false;
        }

        return $this->user()?->can('update', $refund) ?? false;
    }

    public function rules(): array
    {
        return [
            'financial_account_id' => ['sometimes', 'integer'],
            'refund_method' => [
                'sometimes',
                'string',
                'in:cash,bank_transfer,cheque,mpesa,card,other',
            ],
            'reference_number' => ['nullable', 'string', 'max:150'],
            'amount' => ['sometimes', 'numeric', 'min:0.01'],
            'reason' => ['sometimes', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}