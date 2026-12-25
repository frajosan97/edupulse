<?php

declare(strict_types=1);

namespace App\Data\Tenant\Finance;

use Illuminate\Http\Request;

final readonly class FeeStructureFilters
{
    public const SORTABLE = ['name', 'code', 'status', 'created_at'];
    public const STATUSES = ['draft', 'active', 'inactive'];

    public function __construct(
        public ?string $search = null,
        public ?string $status = null,
        public ?int $academicYearId = null,
        public string $sort = 'name',
        public string $dir = 'asc',
        public int $perPage = 10,
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        $sort = (string) $request->input('sort', 'name');
        $dir = strtolower((string) $request->input('dir', 'asc'));
        $status = (string) $request->input('status', '');

        return new self(
            search: self::nullableString($request->input('search')),
            status: in_array($status, self::STATUSES, true) ? $status : null,
            academicYearId: self::nullableInt($request->input('academic_year_id')),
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
            'status' => $this->status,
            'academic_year_id' => $this->academicYearId,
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