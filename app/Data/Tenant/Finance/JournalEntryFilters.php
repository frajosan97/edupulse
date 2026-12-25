<?php

declare(strict_types=1);

namespace App\Data\Tenant\Finance;

use Illuminate\Http\Request;

final readonly class JournalEntryFilters
{
    public const SORTABLE = ['entry_number', 'entry_date', 'status', 'description', 'created_at'];
    public const STATUSES = ['draft', 'posted', 'reversed'];

    public function __construct(
        public ?string $search = null,
        public ?string $status = null,
        public ?int $academicYearId = null,
        public ?int $academicPeriodId = null,
        public ?string $dateFrom = null,
        public ?string $dateTo = null,
        public string $sort = 'entry_date',
        public string $dir = 'desc',
        public int $perPage = 10,
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        $sort = (string) $request->input('sort', 'entry_date');
        $dir = strtolower((string) $request->input('dir', 'desc'));
        $status = (string) $request->input('status', '');

        return new self(
            search: self::nullableString($request->input('search')),
            status: in_array($status, self::STATUSES, true) ? $status : null,
            academicYearId: self::nullableInt($request->input('academic_year_id')),
            academicPeriodId: self::nullableInt($request->input('academic_period_id')),
            dateFrom: self::nullableString($request->input('date_from')),
            dateTo: self::nullableString($request->input('date_to')),
            sort: in_array($sort, self::SORTABLE, true) ? $sort : 'entry_date',
            dir: $dir === 'asc' ? 'asc' : 'desc',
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
            'academic_period_id' => $this->academicPeriodId,
            'date_from' => $this->dateFrom,
            'date_to' => $this->dateTo,
            'sort' => $this->sort,
            'dir' => $this->dir,
            'per_page' => $this->perPage,
        ], fn($v) => $v !== null && $v !== '');
    }

    /** @return array<string, mixed> */
    public function toFilterArray(): array
    {
        return [
            'search' => $this->search,
            'status' => $this->status,
            'academic_year_id' => $this->academicYearId,
            'academic_period_id' => $this->academicPeriodId,
            'date_from' => $this->dateFrom,
            'date_to' => $this->dateTo,
        ];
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
        $i = (int) $value;
        return $i > 0 ? $i : null;
    }
}