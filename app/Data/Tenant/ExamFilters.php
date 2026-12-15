<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\Exam;
use Illuminate\Http\Request;

class ExamFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly ?int $academicYearId = null,
        public readonly ?int $academicPeriodId = null,
        public readonly string $examType = '',
        public readonly string $status = '',
        public readonly string $trashed = '',
        public readonly int $perPage = Exam::DEFAULT_PAGE_SIZE,
        public readonly string $sort = Exam::DEFAULT_SORT,
        public readonly string $dir = Exam::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(Request $request, array $allowedSorts = Exam::SORTS): self
    {
        $sort = (string) $request->query('sort', Exam::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = Exam::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', Exam::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, Exam::SORT_DIRECTIONS, true)) {
            $dir = Exam::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) Exam::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, Exam::PAGE_SIZES, true)) {
            $perPage = Exam::DEFAULT_PAGE_SIZE;
        }

        $examType = (string) $request->query('exam_type', '');
        if ($examType !== '' && !in_array($examType, Exam::EXAM_TYPES, true)) {
            $examType = '';
        }

        $status = (string) $request->query('status', '');
        if ($status !== '' && !in_array($status, Exam::STATUSES, true)) {
            $status = '';
        }

        $trashed = (string) $request->query('trashed', '');
        if (!in_array($trashed, ['only', 'with'], true)) {
            $trashed = '';
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            academicYearId: self::nullableInt($request->query('academic_year_id')),
            academicPeriodId: self::nullableInt($request->query('academic_period_id')),
            examType: $examType,
            status: $status,
            trashed: $trashed,
            perPage: $perPage,
            sort: $sort,
            dir: $dir,
        );
    }

    private static function nullableInt(mixed $value): ?int
    {
        return is_numeric($value) && (int) $value > 0 ? (int) $value : null;
    }

    /** @return array<string, mixed> */
    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'academic_year_id' => $this->academicYearId,
            'academic_period_id' => $this->academicPeriodId,
            'exam_type' => $this->examType,
            'status' => $this->status,
            'trashed' => $this->trashed,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}