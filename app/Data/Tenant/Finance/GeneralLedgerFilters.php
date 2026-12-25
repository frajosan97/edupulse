<?php

declare(strict_types=1);

namespace App\Data\Tenant\Finance;

use Illuminate\Http\Request;

final readonly class GeneralLedgerFilters
{
    public const ACCOUNT_TYPES = ['asset', 'liability', 'equity', 'income', 'expense'];

    public function __construct(
        public ?string $search = null,
        public ?string $accountType = null,
        public ?string $from = null,
        public ?string $to = null,
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        $type = (string) $request->input('account_type', '');

        return new self(
            search: self::nullableString($request->input('search')),
            accountType: in_array($type, self::ACCOUNT_TYPES, true) ? $type : null,
            from: self::nullableString($request->input('from')),
            to: self::nullableString($request->input('to')) ?? now()->toDateString(),
        );
    }

    /** @return array<string, mixed> */
    public function toQueryParams(): array
    {
        return array_filter([
            'search' => $this->search,
            'account_type' => $this->accountType,
            'from' => $this->from,
            'to' => $this->to,
        ], fn($v) => $v !== null && $v !== '');
    }

    /** @return array<string, mixed> */
    public function toFilterArray(): array
    {
        return [
            'search' => $this->search,
            'account_type' => $this->accountType,
            'from' => $this->from,
            'to' => $this->to,
        ];
    }

    private static function nullableString(mixed $value): ?string
    {
        $s = trim((string) ($value ?? ''));
        return $s === '' ? null : $s;
    }
}