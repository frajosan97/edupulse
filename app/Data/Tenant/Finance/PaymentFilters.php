<?php

declare(strict_types=1);

namespace App\Data\Tenant\Finance;

use Illuminate\Http\Request;

final readonly class PaymentFilters
{
    public const SORTABLE = ['receipt_number', 'paid_at', 'status', 'amount'];

    public function __construct(
        public ?string $search = null,
        public ?string $status = null,
        public ?int $paymentMethodId = null,
        public ?int $studentId = null,
        public ?int $financialAccountId = null,
        public string $sort = 'paid_at',
        public string $dir = 'desc',
        public int $perPage = 25,
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        $sort = (string) $request->input('sort', 'paid_at');
        $dir = strtolower((string) $request->input('dir', 'desc'));

        return new self(
            search: self::nullableString($request->input('search')),
            status: self::nullableString($request->input('status')),
            paymentMethodId: self::nullableInt($request->input('payment_method_id')),
            studentId: self::nullableInt($request->input('student_id')),
            financialAccountId: self::nullableInt($request->input('financial_account_id')),
            sort: in_array($sort, self::SORTABLE, true) ? $sort : 'paid_at',
            dir: $dir === 'asc' ? 'asc' : 'desc',
            perPage: min(max((int) $request->input('per_page', 25), 1), 100),
        );
    }

    /** @return array<string, mixed> */
    public function toQueryParams(): array
    {
        return array_filter([
            'search' => $this->search,
            'status' => $this->status,
            'payment_method_id' => $this->paymentMethodId,
            'student_id' => $this->studentId,
            'financial_account_id' => $this->financialAccountId,
            'sort' => $this->sort,
            'dir' => $this->dir,
            'per_page' => $this->perPage,
        ], fn($v) => $v !== null && $v !== '');
    }

    private static function nullableString(mixed $value): ?string
    {
        $s = trim((string) ($value ?? ''));
        return $s === '' ? null : $s;
    }

    private static function nullableInt(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }
        $n = (int) $value;
        return $n > 0 ? $n : null;
    }
}