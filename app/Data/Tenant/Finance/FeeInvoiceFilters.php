<?php

declare(strict_types=1);

namespace App\Data\Tenant\Finance;

use Illuminate\Http\Request;

final readonly class FeeInvoiceFilters
{
    public const SORTABLE = ['invoice_date', 'due_date', 'invoice_number', 'total', 'balance', 'status'];
    public const STATUSES = ['draft', 'issued', 'partially_paid', 'paid', 'cancelled', 'overdue'];
    public const TRASHED = ['', 'only', 'with'];

    public function __construct(
        public ?string $search = null,
        public ?string $status = null,
        public ?int $studentId = null,
        public ?int $academicYearId = null,
        public ?int $academicPeriodId = null,
        public string $trashed = '',
        public string $sort = 'invoice_date',
        public string $dir = 'desc',
        public int $perPage = 25,
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        $sort = (string) $request->input('sort', 'invoice_date');
        $dir = strtolower((string) $request->input('dir', 'desc'));
        $status = (string) $request->input('status', '');
        $trashed = (string) $request->input('trashed', '');

        return new self(
            search: self::nullableString($request->input('search')),
            status: in_array($status, self::STATUSES, true) ? $status : null,
            studentId: self::nullableInt($request->input('student_id')),
            academicYearId: self::nullableInt($request->input('academic_year_id')),
            academicPeriodId: self::nullableInt($request->input('academic_period_id')),
            trashed: in_array($trashed, self::TRASHED, true) ? $trashed : '',
            sort: in_array($sort, self::SORTABLE, true) ? $sort : 'invoice_date',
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
            'academic_year_id' => $this->academicYearId,
            'academic_period_id' => $this->academicPeriodId,
            'trashed' => $this->trashed,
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