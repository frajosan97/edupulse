<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\Invoice;
use Illuminate\Support\Str;

final class ReferenceGenerator
{
    public static function subscription(): string
    {
        return 'SUB-' . now()->format('Ymd') . '-'
            . Str::upper(Str::random(12));
    }

    public static function invoiceForTenant(string $tenantId): string
    {
        $prefix = 'INV-' . now()->format('Ym') . '-';

        $last = Invoice::query()
            ->where('tenant_id', $tenantId)
            ->where('invoice_number', 'like', $prefix . '%')
            ->orderByDesc('invoice_number')
            ->value('invoice_number');

        $seq = $last
            ? ((int) Str::after($last, $prefix)) + 1
            : 1;

        return $prefix . str_pad((string) $seq, 5, '0', STR_PAD_LEFT);
    }
}