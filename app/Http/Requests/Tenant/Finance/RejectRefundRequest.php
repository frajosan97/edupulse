<?php

declare(strict_types=1);

namespace App\Http\Requests\Tenant\Finance;

use App\Models\Refund;
use Illuminate\Foundation\Http\FormRequest;

class RejectRefundRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Refund|null $refund */
        $refund = $this->route('refund');

        if (!$refund instanceof Refund) {
            return false;
        }

        if (!in_array($refund->status, ['pending', 'approved'], true)) {
            return false;
        }

        return $this->user()?->can('reject', $refund) ?? false;
    }

    public function rules(): array
    {
        return [
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}