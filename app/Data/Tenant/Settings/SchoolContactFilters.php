<?php

declare(strict_types=1);

namespace App\Data\Tenant\Settings;

use App\Models\SchoolContact;
use Illuminate\Http\Request;

class SchoolContactFilters
{
    public function __construct(
        public readonly string $search = '',
        public readonly string $contactType = '',
        public readonly string $status = '',
        public readonly ?bool $isPublic = null,
        public readonly ?bool $isPrimary = null,
        public readonly int $perPage = SchoolContact::DEFAULT_PAGE_SIZE,
        public readonly string $sort = SchoolContact::DEFAULT_SORT,
        public readonly string $dir = SchoolContact::DEFAULT_SORT_DIRECTION,
    ) {
    }

    /**
     * @param array<int, string> $allowedSorts
     */
    public static function fromRequest(
        Request $request,
        array $allowedSorts = SchoolContact::SORTS,
    ): self {
        $sort = (string) $request->query(
            'sort',
            SchoolContact::DEFAULT_SORT
        );

        if (!in_array($sort, $allowedSorts, true)) {
            $sort = SchoolContact::DEFAULT_SORT;
        }

        $dir = strtolower((string) $request->query(
            'dir',
            SchoolContact::DEFAULT_SORT_DIRECTION
        ));

        if (!in_array($dir, SchoolContact::SORT_DIRECTIONS, true)) {
            $dir = SchoolContact::DEFAULT_SORT_DIRECTION;
        }

        $perPage = (int) $request->query(
            'per_page',
            (string) SchoolContact::DEFAULT_PAGE_SIZE
        );

        if (!in_array($perPage, SchoolContact::PAGE_SIZES, true)) {
            $perPage = SchoolContact::DEFAULT_PAGE_SIZE;
        }

        $contactType = (string) $request->query('contact_type', '');

        if (
            $contactType !== ''
            && !in_array($contactType, SchoolContact::CONTACT_TYPES, true)
        ) {
            $contactType = '';
        }

        $status = (string) $request->query('status', '');

        if (!in_array($status, ['active', 'inactive'], true)) {
            $status = '';
        }

        return new self(
            search: trim((string) $request->query('search', '')),
            contactType: $contactType,
            status: $status,
            isPublic: self::nullableBoolean($request->query('is_public')),
            isPrimary: self::nullableBoolean($request->query('is_primary')),
            perPage: $perPage,
            sort: $sort,
            dir: $dir,
        );
    }

    /**
     * Convert a query value to a nullable boolean.
     */
    private static function nullableBoolean(mixed $value): ?bool
    {
        if ($value === null || $value === '') {
            return null;
        }

        $boolean = filter_var($value, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);

        return $boolean;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'search' => $this->search,
            'contact_type' => $this->contactType,
            'status' => $this->status,
            'is_public' => $this->isPublic,
            'is_primary' => $this->isPrimary,
            'per_page' => $this->perPage,
            'sort' => $this->sort,
            'dir' => $this->dir,
        ];
    }
}
