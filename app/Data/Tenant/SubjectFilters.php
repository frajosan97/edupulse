<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use Illuminate\Http\Request;

final readonly class SubjectFilters
{
    public function __construct(
        public string $search = '',
        public string $departmentId = '',
        public string $curriculumId = '',
        public string $pathwayId = '',
        public string $type = '',
        public string $isActive = '',
        public string $trashed = '',
        public string $sort = 'name',
        public string $dir = 'asc',
        public int $perPage = 10,
    ) {
    }

    public static function fromRequest(Request $request, array $allowedSorts = ['name']): self
    {
        $sort = (string) $request->input('sort', 'name');

        if (!in_array($sort, $allowedSorts, true)) {
            $sort = in_array('name', $allowedSorts, true) ? 'name' : ($allowedSorts[0] ?? 'id');
        }

        $isActive = $request->input('is_active');

        return new self(
            search: trim((string) $request->input('search', '')),
            departmentId: (string) $request->input('department_id', ''),
            curriculumId: (string) $request->input('curriculum_id', ''),
            pathwayId: (string) $request->input('pathway_id', ''),
            type: (string) $request->input('type', ''),
            isActive: $isActive === true || $isActive === 'true' || $isActive === '1'
            ? '1'
            : ($isActive === false || $isActive === 'false' || $isActive === '0' ? '0' : ''),
            trashed: (string) $request->input('trashed', ''),
            sort: $sort,
            dir: $request->input('dir') === 'desc' ? 'desc' : 'asc',
            perPage: max(1, min(100, (int) $request->input('per_page', 10))),
        );
    }

    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'department_id' => $this->departmentId,
            'curriculum_id' => $this->curriculumId,
            'pathway_id' => $this->pathwayId,
            'type' => $this->type,
            'is_active' => $this->isActive,
            'trashed' => $this->trashed,
            'sort' => $this->sort,
            'dir' => $this->dir,
            'per_page' => $this->perPage,
        ];
    }
}