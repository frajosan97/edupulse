<?php

declare(strict_types=1);

namespace App\Http\Controllers\Landlord;

use App\Data\Landlord\DashboardFilters;
use App\Http\Controllers\Controller;
use App\Models\Landlord\Invoice;
use App\Models\Landlord\Module;
use App\Models\Landlord\Payment;
use App\Models\Landlord\Tenant;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = DashboardFilters::fromRequest($request);

        return Inertia::render('landlord/dashboards/admin', [
            'stats' => $this->stats($filters),
            'revenueTrend' => $this->revenueTrend($filters),
            'tenantGrowth' => $this->tenantGrowth($filters),
            'invoiceBreakdown' => $this->invoiceBreakdown($filters),
            'moduleDistribution' => $this->moduleDistribution($filters),
            'paymentMethods' => $this->paymentMethods($filters),
            'userRoles' => $this->userRoles(),
            'topTenants' => $this->topTenants($filters),
            'recentActivity' => $this->recentActivity($filters),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Stats
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<string, mixed>
     */
    private function stats(DashboardFilters $filters): array
    {
        $now = now();
        $lastMonth = $now->copy()->subMonth();

        $billedThisMonth = (float) Invoice::query()
            ->whereYear('invoice_date', $now->year)
            ->whereMonth('invoice_date', $now->month)
            ->sum('total');

        $billedLastMonth = (float) Invoice::query()
            ->whereYear('invoice_date', $lastMonth->year)
            ->whereMonth('invoice_date', $lastMonth->month)
            ->sum('total');

        $collectedThisMonth = (float) Payment::query()
            ->where('payments.status', 'completed')
            ->whereYear('payment_date', $now->year)
            ->whereMonth('payment_date', $now->month)
            ->sum('amount');

        $collectedLastMonth = (float) Payment::query()
            ->where('payments.status', 'completed')
            ->whereYear('payment_date', $lastMonth->year)
            ->whereMonth('payment_date', $lastMonth->month)
            ->sum('amount');

        $tenantTotal = Tenant::count();
        $tenantActive = Tenant::where('status', 'active')->count();
        $tenantNew = Tenant::query()
            ->whereYear('created_at', $now->year)
            ->whereMonth('created_at', $now->month)
            ->count();
        $tenantLastMonth = Tenant::query()
            ->whereYear('created_at', $lastMonth->year)
            ->whereMonth('created_at', $lastMonth->month)
            ->count();

        $tenantTrend = $tenantLastMonth > 0
            ? round((($tenantNew - $tenantLastMonth) / $tenantLastMonth) * 100, 2)
            : 0.0;

        $invoiceTrend = $billedLastMonth > 0
            ? round((($billedThisMonth - $billedLastMonth) / $billedLastMonth) * 100, 2)
            : 0.0;

        $paymentTrend = $collectedLastMonth > 0
            ? round((($collectedThisMonth - $collectedLastMonth) / $collectedLastMonth) * 100, 2)
            : 0.0;

        $overdueCount = Invoice::query()
            ->whereIn('status', ['issued', 'partially_paid'])
            ->whereDate('due_date', '<', $now->toDateString())
            ->count();

        $outstanding = (float) Invoice::query()
            ->whereIn('status', ['issued', 'partially_paid'])
            ->sum('total');

        return [
            'tenants' => [
                'total' => $tenantTotal,
                'active' => $tenantActive,
                'new_this_month' => $tenantNew,
                'trend_pct' => $tenantTrend,
            ],
            'modules' => [
                'total' => Module::count(),
                'active' => Module::where('is_active', true)->count(),
            ],
            'invoices' => [
                'billed_this_month' => $billedThisMonth,
                'billed_last_month' => $billedLastMonth,
                'trend_pct' => $invoiceTrend,
                'outstanding' => $outstanding,
                'overdue' => $overdueCount,
            ],
            'payments' => [
                'collected_this_month' => $collectedThisMonth,
                'collected_last_month' => $collectedLastMonth,
                'trend_pct' => $paymentTrend,
            ],
            'users' => [
                'total' => User::count(),
                'new_this_month' => User::query()
                    ->whereYear('created_at', $now->year)
                    ->whereMonth('created_at', $now->month)
                    ->count(),
            ],
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Charts
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<int, array{label: string, billed: float, collected: float}>
     */
    private function revenueTrend(DashboardFilters $filters): array
    {
        $isMonthly = in_array($filters->period, ['12m', 'ytd'], true);

        $paymentGroup = $isMonthly
            ? "DATE_FORMAT(payment_date, '%Y-%m')"
            : 'DATE(payment_date)';

        $invoiceGroup = $isMonthly
            ? "DATE_FORMAT(invoice_date, '%Y-%m')"
            : 'DATE(invoice_date)';

        $payments = Payment::query()
            ->selectRaw("{$paymentGroup} as bucket, SUM(amount) as total")
            ->where('payments.status', 'completed')
            ->whereBetween('payment_date', [
                $filters->from->toDateString(),
                $filters->to->toDateString(),
            ])
            ->when($filters->tenantId, fn(Builder $q) => $q->whereHas(
                'invoice',
                fn(Builder $qq) => $qq->where('tenant_id', $filters->tenantId)
            ))
            ->groupBy('bucket')
            ->orderBy('bucket')
            ->pluck('total', 'bucket');

        $invoices = Invoice::query()
            ->selectRaw("{$invoiceGroup} as bucket, SUM(total) as total")
            ->whereBetween('invoice_date', [
                $filters->from->toDateString(),
                $filters->to->toDateString(),
            ])
            ->when($filters->tenantId, fn(Builder $q) => $q->where('tenant_id', $filters->tenantId))
            ->groupBy('bucket')
            ->orderBy('bucket')
            ->pluck('total', 'bucket');

        $buckets = $isMonthly
            ? $this->monthBuckets($filters->from, $filters->to)
            : $this->dayBuckets($filters->from, $filters->to);

        $rows = [];

        foreach ($buckets as $key => $label) {
            $rows[] = [
                'label' => $label,
                'billed' => round((float) ($invoices[$key] ?? 0), 2),
                'collected' => round((float) ($payments[$key] ?? 0), 2),
            ];
        }

        return $rows;
    }

    /**
     * @return array<int, array{label: string, tenants: int}>
     */
    private function tenantGrowth(DashboardFilters $filters): array
    {
        $isMonthly = in_array($filters->period, ['12m', 'ytd'], true);

        $group = $isMonthly
            ? "DATE_FORMAT(created_at, '%Y-%m')"
            : 'DATE(created_at)';

        $created = Tenant::query()
            ->selectRaw("{$group} as bucket, COUNT(*) as total")
            ->whereBetween('created_at', [$filters->from, $filters->to])
            ->groupBy('bucket')
            ->orderBy('bucket')
            ->pluck('total', 'bucket');

        $buckets = $isMonthly
            ? $this->monthBuckets($filters->from, $filters->to)
            : $this->dayBuckets($filters->from, $filters->to);

        $rows = [];

        foreach ($buckets as $key => $label) {
            $rows[] = [
                'label' => $label,
                'tenants' => (int) ($created[$key] ?? 0),
            ];
        }

        return $rows;
    }

    /**
     * @return array{draft: int, issued: int, partially_paid: int, paid: int, cancelled: int}
     */
    private function invoiceBreakdown(DashboardFilters $filters): array
    {
        $rows = Invoice::query()
            ->whereBetween('invoice_date', [
                $filters->from->toDateString(),
                $filters->to->toDateString(),
            ])
            ->when($filters->tenantId, fn(Builder $q) => $q->where('tenant_id', $filters->tenantId))
            ->select('status', DB::raw('COUNT(*) as count'))
            ->groupBy('status')
            ->pluck('count', 'status');

        return [
            'draft' => (int) ($rows['draft'] ?? 0),
            'issued' => (int) ($rows['issued'] ?? 0),
            'partially_paid' => (int) ($rows['partially_paid'] ?? 0),
            'paid' => (int) ($rows['paid'] ?? 0),
            'cancelled' => (int) ($rows['cancelled'] ?? 0),
        ];
    }

    /**
     * @return array<int, array{name: string, code: string, tenants: int}>
     */
    private function moduleDistribution(DashboardFilters $filters): array
    {
        return Module::query()
            ->select('modules.id', 'modules.name', 'modules.code')
            ->withCount([
                'assignments as tenants_count' => function ($q): void {
                    $q->whereIn('status', ['active', 'pending']);
                }
            ])
            ->orderByDesc('tenants_count')
            ->limit(10)
            ->get()
            ->map(fn($m) => [
                'name' => $m->name,
                'code' => $m->code,
                'tenants' => (int) ($m->tenants_count ?? 0),
            ])
            ->all();
    }

    /**
     * @return array<int, array{name: string, value: float}>
     */
    private function paymentMethods(DashboardFilters $filters): array
    {
        return Payment::query()
            ->join('payment_methods', 'payment_methods.id', '=', 'payments.payment_method_id')
            ->where('payments.status', 'completed')
            ->whereBetween('payments.payment_date', [
                $filters->from->toDateString(),
                $filters->to->toDateString(),
            ])
            ->when($filters->tenantId, fn(Builder $q) => $q->whereHas(
                'invoice',
                fn(Builder $qq) => $qq->where('tenant_id', $filters->tenantId)
            ))
            ->select(
                'payment_methods.name',
                DB::raw('SUM(payments.amount) as total')
            )
            ->groupBy('payment_methods.id', 'payment_methods.name')
            ->orderByDesc('total')
            ->get()
            ->map(fn($row) => [
                'name' => (string) $row->name,
                'value' => round((float) $row->total, 2),
            ])
            ->all();
    }

    /**
     * @return array<int, array{role: string, count: int}>
     */
    private function userRoles(): array
    {
        return User::query()
            ->join('model_has_roles', 'model_has_roles.model_id', '=', 'users.id')
            ->join('roles', 'roles.id', '=', 'model_has_roles.role_id')
            ->where('model_has_roles.model_type', User::class)
            ->select('roles.name as role', DB::raw('COUNT(*) as count'))
            ->groupBy('roles.name')
            ->orderByDesc('count')
            ->get()
            ->map(fn($row) => [
                'role' => (string) $row->role,
                'count' => (int) $row->count,
            ])
            ->all();
    }

    /**
     * @return array<int, array{id: string, name: string, revenue: float}>
     */
    private function topTenants(DashboardFilters $filters): array
    {
        return Tenant::query()
            ->select('tenants.id', 'tenants.name')
            ->withSum([
                'payments as revenue' => function ($q) use ($filters): void {
                    $q->where('payments.status', 'completed')
                        ->whereBetween('payments.payment_date', [
                            $filters->from->toDateString(),
                            $filters->to->toDateString(),
                        ]);
                }
            ], 'amount')
            ->orderByDesc('revenue')
            ->limit(8)
            ->get()
            ->map(fn($t) => [
                'id' => (string) $t->id,
                'name' => $t->name,
                'revenue' => round((float) ($t->revenue ?? 0), 2),
            ])
            ->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Activity feed
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<int, array{
     *     type: string, title: string, description: string,
     *     amount: float|null, at: string|null
     * }>
     */
    private function recentActivity(DashboardFilters $filters): array
    {
        $invoices = Invoice::query()
            ->with('tenant:id,name')
            ->whereBetween('invoice_date', [
                $filters->from->toDateString(),
                $filters->to->toDateString(),
            ])
            ->when($filters->tenantId, fn(Builder $q) => $q->where('tenant_id', $filters->tenantId))
            ->latest('invoice_date')
            ->limit(5)
            ->get()
            ->map(fn($i) => [
                'type' => 'invoice',
                'title' => "Invoice {$i->invoice_number}",
                'description' => $i->tenant?->name
                    ? "{$i->tenant->name} · {$i->status}"
                    : (string) $i->status,
                'amount' => (float) $i->total,
                'at' => $i->invoice_date?->toIso8601String(),
            ]);

        $payments = Payment::query()
            ->with(['invoice.tenant:id,name'])
            ->where('payments.status', 'completed')
            ->whereBetween('payments.payment_date', [
                $filters->from->toDateString(),
                $filters->to->toDateString(),
            ])
            ->when($filters->tenantId, fn(Builder $q) => $q->whereHas(
                'invoice',
                fn(Builder $qq) => $qq->where('tenant_id', $filters->tenantId)
            ))
            ->latest('payment_date')
            ->limit(5)
            ->get()
            ->map(fn($p) => [
                'type' => 'payment',
                'title' => "Payment {$p->reference}",
                'description' => $p->invoice?->tenant?->name
                    ? "{$p->invoice->tenant->name} · {$p->status}"
                    : (string) $p->status,
                'amount' => (float) $p->amount,
                'at' => $p->payment_date?->toIso8601String(),
            ]);

        $tenants = Tenant::query()
            ->whereBetween('created_at', [$filters->from, $filters->to])
            ->latest('created_at')
            ->limit(5)
            ->get()
            ->map(fn($t) => [
                'type' => 'tenant',
                'title' => "New tenant: {$t->name}",
                'description' => (string) $t->institution_type,
                'amount' => null,
                'at' => $t->created_at?->toIso8601String(),
            ]);

        /** @var Collection<int, array<string, mixed>> $combined */
        $combined = collect()
            ->concat($invoices)
            ->concat($payments)
            ->concat($tenants)
            ->sortByDesc(fn(array $row) => $row['at'] ?? '')
            ->values();

        return $combined->take(15)->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<string, string>
     */
    private function monthBuckets(Carbon $from, Carbon $to): array
    {
        $buckets = [];
        $cursor = $from->copy()->startOfMonth();

        while ($cursor->lte($to)) {
            $buckets[$cursor->format('Y-m')] = $cursor->format('M Y');
            $cursor->addMonth();
        }

        return $buckets;
    }

    /**
     * @return array<string, string>
     */
    private function dayBuckets(Carbon $from, Carbon $to): array
    {
        $buckets = [];
        $cursor = $from->copy()->startOfDay();

        while ($cursor->lte($to)) {
            $buckets[$cursor->format('Y-m-d')] = $cursor->format('M j');
            $cursor->addDay();
        }

        return $buckets;
    }
}