<?php

declare(strict_types=1);

namespace App\Data\Landlord;

use App\Models\Landlord\Invoice;
use Illuminate\Http\Request;

class InvoiceFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly string $status = '',
        public readonly int $perPage = Invoice::DEFAULT_PAGE_SIZE,
        public readonly string $sort = Invoice::DEFAULT_SORT,
        public readonly string $dir = Invoice::DEFAULT_SORT_DIRECTION,
    ) {
    }

    /**
     * @param array<int, string> $allowedSorts
     */
    public static function fromRequest(
        Request $request,
        array $allowedSorts
    ): self {
        $sort = (string) $request->query(
            'sort',
            Invoice::DEFAULT_SORT
        );

        if (!in_array($sort, $allowedSorts, true)) {
            $sort = Invoice::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query(
            'dir',
            Invoice::DEFAULT_SORT_DIRECTION
        ));

        if (!in_array($dir, Invoice::SORT_DIRECTIONS, true)) {
            $dir = Invoice::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query(
            'per_page',
            (string) Invoice::DEFAULT_PAGE_SIZE
        );

        if (!in_array($perPage, Invoice::PAGE_SIZES, true)) {
            $perPage = Invoice::DEFAULT_PAGE_SIZE;
        }

        return new self(
            search: (string) $request->query('search', ''),
            status: (string) $request->query('status', ''),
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
            'status' => $this->status,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}