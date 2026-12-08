<?php

declare(strict_types=1);

namespace App\Data\Tenant\Settings;

use App\Models\SchoolImage;
use Illuminate\Http\Request;

class SchoolImageFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly string $imageType = '',
        public readonly string $visibility = '',
        public readonly string $status = '',
        public readonly int $perPage = SchoolImage::DEFAULT_PAGE_SIZE,
        public readonly string $sort = SchoolImage::DEFAULT_SORT,
        public readonly string $dir = SchoolImage::DEFAULT_SORT_DIRECTION,
    ) {
    }

    public static function fromRequest(
        Request $request,
        array $allowedSorts = SchoolImage::SORTS,
    ): self {
        $sort = (string) $request->query('sort', SchoolImage::DEFAULT_SORT);

        if (!in_array($sort, $allowedSorts, true)) {
            $sort = SchoolImage::DEFAULT_SORT;
        }

        $dir = strtolower(
            (string) $request->query('dir', SchoolImage::DEFAULT_SORT_DIRECTION)
        );

        if (!in_array($dir, SchoolImage::SORT_DIRECTIONS, true)) {
            $dir = SchoolImage::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query(
            'per_page',
            (string) SchoolImage::DEFAULT_PAGE_SIZE
        );

        if (!in_array($perPage, SchoolImage::PAGE_SIZES, true)) {
            $perPage = SchoolImage::DEFAULT_PAGE_SIZE;
        }

        $imageType = trim((string) $request->query('image_type', ''));

        if (
            $imageType !== ''
            && !array_key_exists($imageType, SchoolImage::typeOptions())
        ) {
            $imageType = '';
        }

        $visibility = trim((string) $request->query('visibility', ''));

        if (!in_array($visibility, ['public', 'private'], true)) {
            $visibility = '';
        }

        $status = trim((string) $request->query('status', ''));

        if (!in_array($status, ['active', 'inactive'], true)) {
            $status = '';
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            imageType: $imageType,
            visibility: $visibility,
            status: $status,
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
            'image_type' => $this->imageType,
            'visibility' => $this->visibility,
            'status' => $this->status,
            'is_active' => match ($this->status) {
                'active' => true,
                'inactive' => false,
                default => null,
            },
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}