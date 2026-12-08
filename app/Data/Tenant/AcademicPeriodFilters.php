<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\AcademicPeriod;
use Illuminate\Http\Request;

final readonly class AcademicPeriodFilters
{
    public function __construct(
        public string $search,
        public string $academic_year_id,
        public string $period_type,
        public string $status,
        public string $is_current,
        public string $trashed,
        public string $sort,
        public string $dir,
        public int $per_page,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = AcademicPeriod::SORTS,
    ): self {
        $sort = (string) $request->input(
            'sort',
            AcademicPeriod::DEFAULT_SORT
        );

        $dir = strtolower((string) $request->input(
            'dir',
            AcademicPeriod::DEFAULT_SORT_DIRECTION
        ));

        $perPage = (int) $request->input(
            'per_page',
            AcademicPeriod::DEFAULT_PAGE_SIZE
        );

        $academicYearId = (string) $request->input(
            'academic_year_id',
            ''
        );

        $periodType = (string) $request->input('period_type', '');
        $status = (string) $request->input('status', '');
        $isCurrent = (string) $request->input('is_current', '');
        $trashed = (string) $request->input('trashed', '');

        return new self(
            search: trim((string) $request->input('search', '')),

            academic_year_id: ctype_digit($academicYearId)
            ? $academicYearId
            : '',

            period_type: in_array(
                $periodType,
                AcademicPeriod::PERIOD_TYPES,
                true
            ) ? $periodType : '',

            status: in_array(
                $status,
                AcademicPeriod::STATUSES,
                true
            ) ? $status : '',

            is_current: in_array($isCurrent, ['0', '1'], true)
            ? $isCurrent
            : '',

            trashed: in_array($trashed, ['only', 'with'], true)
            ? $trashed
            : '',

            sort: in_array($sort, $allowedSorts, true)
            ? $sort
            : AcademicPeriod::DEFAULT_SORT,

            dir: in_array($dir, AcademicPeriod::SORT_DIRECTIONS, true)
            ? $dir
            : AcademicPeriod::DEFAULT_SORT_DIRECTION,

            per_page: in_array(
                $perPage,
                AcademicPeriod::PAGE_SIZES,
                true
            ) ? $perPage : AcademicPeriod::DEFAULT_PAGE_SIZE,
        );
    }

    /**
     * Convert filters into an array for the model scope.
     *
     * @return array<string, string|int>
     */
    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'academic_year_id' => $this->academic_year_id,
            'period_type' => $this->period_type,
            'status' => $this->status,
            'is_current' => $this->is_current,
            'trashed' => $this->trashed,
            'sort' => $this->sort,
            'dir' => $this->dir,
            'per_page' => $this->per_page,
        ];
    }
}
