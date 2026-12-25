<?php

declare(strict_types=1);

namespace App\Data\Tenant\Finance;

use Illuminate\Http\Request;

final readonly class StudentCreditFilters
{
    public const SORTABLE = ['credit_number', 'amount', 'balance', 'status', 'created_at'];
    public const STATUSES = [
        'available',
        'partially_used',
        'used',
        'partially_refunded',
        'refunded',
        'cancelled',
    ];

    public function __construct(
        public ?string $search = null,
        public ?string $status = null,
        public ?int $studentId = null,
        public ?string $currency = null,
        public string $sort = 'created_at',
        public string $dir = 'desc',
        public int $perPage = 25,
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        $sort = (string) $request->input('sort', 'created_at');
        $dir = strtolower((string) $request->input('dir', 'desc'));
        $status = (string) $request->input('status', '');
        $currency = strtoupper(trim((string) $request->input('currency', '')));

        return new self(
            search: self::nullableString($request->input('search')),
            status: in_array($status, self::STATUSES, true) ? $status : null,
            studentId: self::nullableInt($request->input('student_id')),
            currency: $currency === '' ? null : $currency,
            sort: in_array($sort, self::SORTABLE, true) ? $sort : 'created_at',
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
            'student_id' => $this->studentId,
            'currency' => $this->currency,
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