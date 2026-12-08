<?php

declare(strict_types=1);

namespace App\Data\Landlord;

use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class DashboardFilters
{
    public const PERIODS = [
        '7d' => 'Last 7 days',
        '30d' => 'Last 30 days',
        '90d' => 'Last 90 days',
        '12m' => 'Last 12 months',
        'ytd' => 'Year to date',
    ];

    public const DEFAULT_PERIOD = '30d';

    public function __construct(
        public readonly string $period = self::DEFAULT_PERIOD,
        public readonly Carbon $from,
        public readonly Carbon $to,
        public readonly ?string $tenantId = null,
    ) {
    }

    public static function fromRequest(Request $request): self
    {
        $period = (string) $request->query('period', self::DEFAULT_PERIOD);

        if (!array_key_exists($period, self::PERIODS)) {
            $period = self::DEFAULT_PERIOD;
        }

        [$from, $to] = self::resolveRange($period);

        $tenantId = $request->query('tenant_id');
        $tenantId = is_string($tenantId) && $tenantId !== '' ? $tenantId : null;

        return new self(
            period: $period,
            from: $from,
            to: $to,
            tenantId: $tenantId,
        );
    }

    /**
     * @return array{0: Carbon, 1: Carbon}
     */
    private static function resolveRange(string $period): array
    {
        $now = Carbon::now();

        return match ($period) {
            '7d' => [$now->copy()->subDays(7)->startOfDay(), $now->copy()->endOfDay()],
            '30d' => [$now->copy()->subDays(30)->startOfDay(), $now->copy()->endOfDay()],
            '90d' => [$now->copy()->subDays(90)->startOfDay(), $now->copy()->endOfDay()],
            '12m' => [$now->copy()->subMonths(12)->startOfMonth(), $now->copy()->endOfDay()],
            'ytd' => [$now->copy()->startOfYear(), $now->copy()->endOfDay()],
            default => [$now->copy()->subDays(30)->startOfDay(), $now->copy()->endOfDay()],
        };
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        return [
            'period' => $this->period,
            'from' => $this->from->toDateString(),
            'to' => $this->to->toDateString(),
            'tenant_id' => $this->tenantId,
        ];
    }
}