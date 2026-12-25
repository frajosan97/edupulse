<?php

declare(strict_types=1);

namespace App\Data\Tenant\Finance;

use Illuminate\Http\Request;

final readonly class ExpenseFilters
{
    public const SORTABLE = ['expense_date', 'expense_number', 'total', 'status'];
    public const STATUSES = ['draft', 'pending', 'approved', 'partially_paid', 'paid', 'cancelled'];

    public function __construct(
        public ?string $search = null,
        public ?string $status = null,
        public ?int $expenseCategoryId = null,
        public ?int $vendorId = null,
        public string $sort = 'expense_date',
        public string $dir = 'desc',
        public int $perPage = 25,
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        $sort = (string) $request->input('sort', 'expense_date');
        $dir = strtolower((string) $request->input('dir', 'desc'));
        $status = (string) $request->input('status', '');

        return new self(
            search: self::nullableString($request->input('search')),
            status: in_array($status, self::STATUSES, true) ? $status : null,
            expenseCategoryId: self::nullableInt($request->input('expense_category_id')),
            vendorId: self::nullableInt($request->input('vendor_id')),
            sort: in_array($sort, self::SORTABLE, true) ? $sort : 'expense_date',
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
            'expense_category_id' => $this->expenseCategoryId,
            'vendor_id' => $this->vendorId,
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