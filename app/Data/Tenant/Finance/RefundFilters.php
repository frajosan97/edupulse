<?php

declare(strict_types=1);

namespace App\Data\Tenant\Finance;

use Illuminate\Http\Request;

final readonly class RefundFilters
{
    public const SORTABLE = ['refund_number', 'amount', 'status', 'created_at'];
    public const STATUSES = ['pending', 'approved', 'rejected', 'processed', 'cancelled'];

    public function __construct(
        public ?string $search = null,
        public ?string $status = null,
        public ?int $studentId = null,
        public ?string $refundMethod = null,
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
        $method = (string) $request->input('refund_method', '');

        return new self(
            search: self::nullableString($request->input('search')),
            status: in_array($status, self::STATUSES, true) ? $status : null,
            studentId: self::nullableInt($request->input('student_id')),
            refundMethod: $method === '' ? null : $method,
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
            'refund_method' => $this->refundMethod,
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