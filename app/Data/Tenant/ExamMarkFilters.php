<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\ExamMark;
use Illuminate\Http\Request;

class ExamMarkFilters
{
    public function __construct(
        public readonly ?int $examId = null,
        public readonly ?int $studentId = null,
        public readonly string $status = '',
        public readonly string $search = '',
        public readonly int $perPage = ExamMark::DEFAULT_PAGE_SIZE,
        public readonly string $sort = ExamMark::DEFAULT_SORT,
        public readonly string $dir = ExamMark::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(Request $request, array $allowedSorts = ExamMark::SORTS): self
    {
        $sort = (string) $request->query('sort', ExamMark::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = ExamMark::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', ExamMark::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, ExamMark::SORT_DIRECTIONS, true)) {
            $dir = ExamMark::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) ExamMark::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, ExamMark::PAGE_SIZES, true)) {
            $perPage = ExamMark::DEFAULT_PAGE_SIZE;
        }

        $status = (string) $request->query('status', '');
        if ($status !== '' && !in_array($status, ExamMark::STATUSES, true)) {
            $status = '';
        }

        return new self(
            examId: self::nullableInt($request->query('exam_id')),
            studentId: self::nullableInt($request->query('student_id')),
            status: $status,
            search: trim((string) $request->query('search', '')),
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
            'exam_id' => $this->examId,
            'student_id' => $this->studentId,
            'status' => $this->status,
            'search' => $this->search,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}