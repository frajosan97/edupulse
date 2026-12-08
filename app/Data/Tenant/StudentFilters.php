<?php

declare(strict_types=1);

namespace App\Data\Tenant;

use Illuminate\Http\Request;

final readonly class StudentFilters
{
    public function __construct(
        public string $search = '',
        public string $status = '',
        public string $trashed = '',
        public string $sort = 'created_at',
        public string $dir = 'desc',
        public int $perPage = 15,
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        $sort = (string) $request->input('sort', 'created_at');

        if (!in_array($sort, ['created_at', 'name', 'admission_number', 'student_status'], true)) {
            $sort = 'created_at';
        }

        return new self(
            search: (string) $request->input('search', ''),
            status: (string) $request->input('status', ''),
            trashed: (string) $request->input('trashed', ''),
            sort: $sort,
            dir: $request->input('dir') === 'asc' ? 'asc' : 'desc',
            perPage: max(1, min(100, (int) $request->input('per_page', 15))),
        );
    }

    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'status' => $this->status,
            'trashed' => $this->trashed,
            'sort' => $this->sort,
            'dir' => $this->dir,
            'per_page' => $this->perPage,
        ];
    }
}