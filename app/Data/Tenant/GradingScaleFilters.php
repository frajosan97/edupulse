<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use App\Models\GradingScale;
use Illuminate\Http\Request;

class GradingScaleFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly ?int $gradingSystemId = null,
        public readonly string $trashed = '',
        public readonly int $perPage = GradingScale::DEFAULT_PAGE_SIZE,
        public readonly string $sort = GradingScale::DEFAULT_SORT,
        public readonly string $dir = GradingScale::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = GradingScale::SORTS,
    ): self {
        $sort = (string) $request->query('sort', GradingScale::DEFAULT_SORT);
        if (!in_array($sort, $allowedSorts, true)) {
            $sort = GradingScale::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query('dir', GradingScale::DEFAULT_SORT_DIRECTION));
        if (!in_array($dir, GradingScale::SORT_DIRECTIONS, true)) {
            $dir = GradingScale::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query('per_page', (string) GradingScale::DEFAULT_PAGE_SIZE);
        if (!in_array($perPage, GradingScale::PAGE_SIZES, true)) {
            $perPage = GradingScale::DEFAULT_PAGE_SIZE;
        }

        $trashed = (string) $request->query('trashed', '');
        if (!in_array($trashed, ['only', 'with'], true)) {
            $trashed = '';
        }

        $gradingSystemId = $request->query('grading_system_id');

        return new self(
            search: trim((string) $request->query('search', '')),
            gradingSystemId: is_numeric($gradingSystemId) && (int) $gradingSystemId > 0
            ? (int) $gradingSystemId
            : null,
            trashed: $trashed,
            perPage: $perPage,
            sort: $sort,
            dir: $dir,
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'grading_system_id' => $this->gradingSystemId,
            'trashed' => $this->trashed,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}