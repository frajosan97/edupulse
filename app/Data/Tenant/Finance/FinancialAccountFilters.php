<?php

declare(strict_types=1);

namespace App\Data\Tenant\Finance;

use Illuminate\Http\Request;

final readonly class FinancialAccountFilters
{
    public const SORTABLE = ['name', 'account_type', 'is_active'];
    public const ACCOUNT_TYPES = ['cash', 'bank', 'mobile_money'];

    public function __construct(
        public ?string $search = null,
        public ?string $accountType = null,
        public ?bool $isActive = null,
        public string $sort = 'name',
        public string $dir = 'asc',
        public int $perPage = 10,
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        $sort = (string) $request->input('sort', 'name');
        $dir = strtolower((string) $request->input('dir', 'asc'));
        $type = (string) $request->input('account_type', '');

        return new self(
            search: self::nullableString($request->input('search')),
            accountType: in_array($type, self::ACCOUNT_TYPES, true) ? $type : null,
            isActive: self::nullableBool($request->input('is_active')),
            sort: in_array($sort, self::SORTABLE, true) ? $sort : 'name',
            dir: $dir === 'desc' ? 'desc' : 'asc',
            perPage: min(max((int) $request->input('per_page', 10), 1), 100),
        );
    }

    /** @return array<string, mixed> */
    public function toQueryParams(): array
    {
        return array_filter([
            'search' => $this->search,
            'account_type' => $this->accountType,
            'is_active' => $this->isActive === null ? null : ($this->isActive ? '1' : '0'),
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

    private static function nullableBool(mixed $value): ?bool
    {
        if ($value === null || $value === '') {
            return null;
        }
        if (is_bool($value)) {
            return $value;
        }
        return filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
    }
}