<?php

declare(strict_types=1);

namespace App\Services\Landlord;

use App\Exceptions\Landlord\DomainException;
use App\Models\Landlord\Domain;
use App\Models\Landlord\Invoice;
use App\Models\Landlord\Module;
use App\Models\Landlord\Tenant;
use App\Models\Landlord\TenantModule;
use App\Support\TenantIdGenerator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class TenantService
{
    private const TRANSITIONS = [
        'pending' => ['active', 'cancelled'],
        'active' => ['suspended', 'cancelled'],
        'suspended' => ['active', 'cancelled'],
        'cancelled' => [],
    ];

    private const BILLING_PERIODS = [
        'monthly' => 1,
        'termly' => 4,
        'quarterly' => 3,
        'yearly' => 12,
    ];

    private const INVOICE_NUMBER_PREFIX = 'INV';

    private const INVOICE_DUE_DAYS = 14;

    public function create(array $data): Tenant
    {
        return DB::transaction(function () use ($data): Tenant {
            $domains = $data['domains'] ?? [];
            $modules = $data['modules'] ?? [];

            unset($data['domains'], $data['modules'], $data['id']);

            $now = Carbon::now();

            $tenantId = TenantIdGenerator::fromName($data['name']);

            $databasePrefix = config('tenancy.database.prefix', '');
            $databaseName = $databasePrefix . $tenantId;

            if (app()->environment('production')) {
                $databaseName = 'frajosan_' . $databaseName;
            }

            $data = array_merge($data, [
                'id' => $tenantId,
                'tenancy_db_connection' => 'mysql',
                'tenancy_db_name' => $databaseName,
                'tenancy_db_host' => '127.0.0.1',
                'tenancy_db_port' => '3306',
                'status' => 'pending',
                'trial_starts_at' => $now,
                'trial_ends_at' => $now->copy()->addDays(30),
            ]);

            $tenant = Tenant::withoutEvents(
                fn() => Tenant::create($data)
            );

            $this->syncDomains($tenant, $domains, true);
            $this->syncModules($tenant, $modules);

            return $this->freshTenant($tenant);
        });
    }

    public function update(Tenant $tenant, array $data): Tenant
    {
        return DB::transaction(function () use ($tenant, $data): Tenant {
            if ($tenant->status === 'cancelled') {
                throw DomainException::cannotDelete(
                    'Cancelled tenants are immutable.'
                );
            }

            $domains = $data['domains'] ?? null;
            $modules = $data['modules'] ?? null;

            unset(
                $data['id'],
                $data['status'],
                $data['trial_starts_at'],
                $data['trial_ends_at'],
                $data['activated_at'],
                $data['suspended_at'],
                $data['cancelled_at'],
                $data['domains'],
                $data['modules'],
            );

            if ($data !== []) {
                $tenant->update($data);
            }

            if ($domains !== null) {
                $this->syncDomains($tenant, $domains, false);
            }

            if ($modules !== null) {
                $this->syncModules($tenant, $modules);
            }

            return $this->freshTenant($tenant);
        });
    }

    public function activate(Tenant $tenant): Tenant
    {
        $this->assertTransition($tenant, 'active');

        return DB::transaction(function () use ($tenant): Tenant {
            $tenant = Tenant::query()
                ->whereKey($tenant->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $this->assertTransition($tenant, 'active');

            $now = Carbon::now();

            $tenant->forceFill([
                'status' => 'active',
                'activated_at' => $tenant->activated_at ?? $now,
                'suspended_at' => null,
            ])->save();

            $assignments = $tenant->moduleAssignments()
                ->where('status', 'pending')
                ->with('module')
                ->get();

            foreach ($assignments as $assignment) {
                $billingMonths = self::BILLING_PERIODS[
                    $assignment->billing_cycle
                ] ?? null;

                if ($billingMonths === null) {
                    throw ValidationException::withMessages([
                        'modules' => 'A selected module has an invalid billing cycle.',
                    ]);
                }

                $assignment->forceFill([
                    'status' => 'active',
                    'activated_at' => $now,
                    'billing_start_date' => $now,
                    'billing_end_date' => $now->copy()->addMonths($billingMonths),
                ])->save();
            }

            if ($assignments->isNotEmpty()) {
                $this->generateActivationInvoice($tenant, $assignments, $now);
            }

            return $this->freshTenant($tenant);
        });
    }

    public function suspend(Tenant $tenant, ?string $reason = null): Tenant
    {
        return DB::transaction(function () use ($tenant, $reason): Tenant {
            $this->assertTransition($tenant, 'suspended');

            $tenant->forceFill([
                'status' => 'suspended',
                'suspended_at' => Carbon::now(),
            ])->save();

            $tenant->moduleAssignments()
                ->where('status', 'active')
                ->update(['status' => 'suspended']);

            if ($reason !== null) {
                $tenant->forceFill([
                    'data->suspension_reason' => $reason,
                ])->save();
            }

            return $this->freshTenant($tenant);
        });
    }

    public function resume(Tenant $tenant): Tenant
    {
        return DB::transaction(function () use ($tenant): Tenant {
            $this->assertTransition($tenant, 'active');

            $tenant->forceFill([
                'status' => 'active',
                'suspended_at' => null,
            ])->save();

            $tenant->moduleAssignments()
                ->where('status', 'suspended')
                ->update(['status' => 'active']);

            return $this->freshTenant($tenant);
        });
    }

    public function cancel(Tenant $tenant): Tenant
    {
        return DB::transaction(function () use ($tenant): Tenant {
            $this->assertTransition($tenant, 'cancelled');

            $tenant->forceFill([
                'status' => 'cancelled',
                'cancelled_at' => Carbon::now(),
            ])->save();

            $tenant->moduleAssignments()
                ->whereIn('status', ['pending', 'active', 'suspended'])
                ->update(['status' => 'inactive']);

            $tenant->domains()->delete();

            return $this->freshTenant($tenant);
        });
    }

    public function delete(Tenant $tenant): bool
    {
        return DB::transaction(function () use ($tenant): bool {
            $hasOutstandingInvoices = $tenant->invoices()
                ->whereNotIn('status', ['paid', 'cancelled'])
                ->exists();

            if ($hasOutstandingInvoices) {
                throw DomainException::cannotDelete(
                    'Tenant has outstanding invoices and cannot be deleted.'
                );
            }

            if ($tenant->status !== 'cancelled') {
                $this->cancel($tenant);
            }

            $tenant->moduleAssignments()->delete();

            return (bool) $tenant->delete();
        });
    }

    public function restore(string $tenantId): Tenant
    {
        return DB::transaction(function () use ($tenantId): Tenant {
            $tenant = Tenant::withTrashed()->findOrFail($tenantId);

            $tenant->restore();

            Domain::withTrashed()
                ->where('tenant_id', $tenant->id)
                ->restore();

            TenantModule::withTrashed()
                ->where('tenant_id', $tenant->id)
                ->restore();

            return $this->freshTenant($tenant);
        });
    }

    private function generateActivationInvoice(
        Tenant $tenant,
        $assignments,
        Carbon $invoiceDate,
    ): Invoice {
        $invoice = $tenant->invoices()->create([
            'invoice_number' => $this->generateInvoiceNumber($tenant, $invoiceDate),
            'invoice_date' => $invoiceDate->toDateString(),
            'due_date' => $invoiceDate
                ->copy()
                ->addDays(self::INVOICE_DUE_DAYS)
                ->toDateString(),
            'currency' => $tenant->currency ?: 'KES',
            'subtotal' => 0,
            'discount' => 0,
            'tax' => 0,
            'total' => 0,
            'status' => 'issued',
            'notes' => 'Initial subscription invoice generated upon tenant activation.',
        ]);

        $subtotal = 0;

        foreach ($assignments as $assignment) {
            $module = $assignment->module;

            $moduleName = $module?->name ?? 'Module';
            $includedStudents = (int) ($module?->included_students ?? 0);
            $studentCount = (int) $assignment->student_count;

            $baseAmount = (float) (
                $assignment->custom_amount
                ?? $module?->base_price
                ?? 0
            );

            $perStudentPrice = (float) (
                $assignment->custom_per_student_price
                ?? $module?->per_student_price
                ?? 0
            );

            $extraStudents = max(0, $studentCount - $includedStudents);

            $billingStart = Carbon::parse($assignment->billing_start_date)->toDateString();
            $billingEnd = Carbon::parse($assignment->billing_end_date)->toDateString();

            $periodDescription = sprintf(
                '%s billing (%s to %s)',
                ucfirst($assignment->billing_cycle),
                $billingStart,
                $billingEnd
            );

            $baseDescription = sprintf(
                '%s - Base subscription. %s. Includes up to %d students; registered students: %d.',
                $moduleName,
                $periodDescription,
                $includedStudents,
                $studentCount
            );

            $invoice->items()->create([
                'module_id' => $assignment->module_id,
                'description' => $baseDescription,
                'quantity' => 1,
                'unit_price' => round($baseAmount, 2),
                'total' => round($baseAmount, 2),
            ]);

            $subtotal += $baseAmount;

            if ($extraStudents > 0 && $perStudentPrice > 0) {
                $extraStudentsTotal = $extraStudents * $perStudentPrice;

                $invoice->items()->create([
                    'module_id' => $assignment->module_id,
                    'description' => sprintf(
                        '%s - Additional students (%d students at %s %s each). %s.',
                        $moduleName,
                        $extraStudents,
                        $tenant->currency ?: 'KES',
                        number_format($perStudentPrice, 2),
                        $periodDescription
                    ),
                    'quantity' => $extraStudents,
                    'unit_price' => round($perStudentPrice, 2),
                    'total' => round($extraStudentsTotal, 2),
                ]);

                $subtotal += $extraStudentsTotal;
            }
        }

        $subtotal = round($subtotal, 2);

        $invoice->forceFill([
            'subtotal' => $subtotal,
            'total' => $subtotal,
        ])->save();

        return $invoice->load('items');
    }

    private function generateInvoiceNumber(Tenant $tenant, Carbon $invoiceDate): string
    {
        $year = $invoiceDate->format('Y');

        $prefix = sprintf('%s-%s-', self::INVOICE_NUMBER_PREFIX, $year);

        $existingNumbers = Invoice::withTrashed()
            ->where('tenant_id', $tenant->id)
            ->where('invoice_number', 'like', $prefix . '%')
            ->lockForUpdate()
            ->pluck('invoice_number');

        $lastNumber = 0;

        foreach ($existingNumbers as $existingNumber) {
            if (preg_match('/-(\d+)$/', $existingNumber, $matches)) {
                $lastNumber = max($lastNumber, (int) $matches[1]);
            }
        }

        do {
            $lastNumber++;

            $invoiceNumber = $prefix . str_pad((string) $lastNumber, 6, '0', STR_PAD_LEFT);
        } while (
            Invoice::withTrashed()
                ->where('tenant_id', $tenant->id)
                ->where('invoice_number', $invoiceNumber)
                ->exists()
        );

        return $invoiceNumber;
    }

    /**
     * Sync the tenant's domains.
     */
    private function syncDomains(
        Tenant $tenant,
        array $domains,
        bool $replacePrimary
    ): void {
        if ($domains === []) {
            $tenant->domains()->delete();
            return;
        }

        $domains = array_values($domains);

        $primaryIndex = null;
        $domainNames = [];

        foreach ($domains as $index => $item) {
            $domainName = $this->normalizeDomainName($item['domain'] ?? '');

            if (in_array($domainName, $domainNames, true)) {
                throw ValidationException::withMessages([
                    "domains.{$index}.domain" => 'A domain cannot be selected more than once.',
                ]);
            }

            $domainNames[] = $domainName;

            if (!empty($item['is_primary'])) {
                if ($primaryIndex !== null) {
                    throw ValidationException::withMessages([
                        'domains' => 'Only one primary domain is allowed.',
                    ]);
                }

                $primaryIndex = $index;
            }
        }

        if ($primaryIndex === null) {
            if ($replacePrimary) {
                $primaryIndex = 0;
            } else {
                $existingPrimary = $tenant->domains()
                    ->where('is_primary', true)
                    ->first();

                foreach ($domains as $index => $item) {
                    if (
                        isset($item['id'])
                        && $existingPrimary
                        && (string) $item['id'] === (string) $existingPrimary->id
                    ) {
                        $primaryIndex = $index;
                        break;
                    }
                }

                $primaryIndex ??= 0;
            }
        }

        // Clear primary flags first so there is never more than one primary.
        $tenant->domains()->where('is_primary', true)->update(['is_primary' => false]);

        $syncedDomainIds = [];

        foreach ($domains as $index => $item) {
            $domainName = $this->normalizeDomainName($item['domain'] ?? '');
            $domainId = $item['id'] ?? null;

            $domain = null;

            if ($domainId !== null) {
                $domain = Domain::withTrashed()
                    ->where('tenant_id', $tenant->id)
                    ->whereKey($domainId)
                    ->first();

                if (!$domain) {
                    throw ValidationException::withMessages([
                        "domains.{$index}.id" => 'The selected domain does not belong to this tenant.',
                    ]);
                }
            } else {
                $domain = Domain::withTrashed()
                    ->where('tenant_id', $tenant->id)
                    ->where('domain', $domainName)
                    ->first();
            }

            $belongsToAnotherTenant = Domain::withTrashed()
                ->where('domain', $domainName)
                ->where('tenant_id', '!=', $tenant->id)
                ->exists();

            if ($belongsToAnotherTenant) {
                throw ValidationException::withMessages([
                    "domains.{$index}.domain" => 'This domain is already registered to another tenant.',
                ]);
            }

            $domain ??= new Domain();

            $domain->forceFill([
                'domain' => $domainName,
                'tenant_id' => $tenant->id,
                'is_primary' => $index === $primaryIndex,
                'status' => $domain->exists ? $domain->status : 'active',
            ]);

            if ($domain->trashed()) {
                $domain->restore();
            }

            $domain->save();

            $syncedDomainIds[] = $domain->id;
        }

        $tenant->domains()
            ->whereNotIn('id', $syncedDomainIds)
            ->delete();
    }

    private function normalizeDomainName(string $domain): string
    {
        return strtolower(trim($domain));
    }

    private function syncModules(Tenant $tenant, array $selections): void
    {
        $moduleIds = array_map(
            fn(array $item): int => (int) $item['module_id'],
            $selections
        );

        if (count($moduleIds) !== count(array_unique($moduleIds))) {
            throw ValidationException::withMessages([
                'modules' => 'A module cannot be selected more than once.',
            ]);
        }

        $moduleIds = array_values($moduleIds);

        if ($moduleIds === []) {
            $tenant->moduleAssignments()->delete();
            return;
        }

        $modules = Module::query()
            ->whereIn('id', $moduleIds)
            ->where('is_active', true)
            ->get()
            ->keyBy('id');

        if ($modules->count() !== count($moduleIds)) {
            throw ValidationException::withMessages([
                'modules' => 'One or more selected modules are unavailable.',
            ]);
        }

        $existingAssignments = TenantModule::withTrashed()
            ->where('tenant_id', $tenant->id)
            ->get()
            ->keyBy('module_id');

        foreach ($selections as $index => $selection) {
            $moduleId = (int) $selection['module_id'];
            $module = $modules->get($moduleId);

            if (!$module) {
                throw ValidationException::withMessages([
                    "modules.{$index}.module_id" => 'The selected module is unavailable.',
                ]);
            }

            $studentCount = (int) ($selection['student_count'] ?? $tenant->student_count ?? 0);

            if ($studentCount < 0) {
                throw ValidationException::withMessages([
                    "modules.{$index}.student_count" => 'Student count cannot be negative.',
                ]);
            }

            $billingCycle = $selection['billing_cycle'] ?? 'yearly';

            if (!isset(self::BILLING_PERIODS[$billingCycle])) {
                throw ValidationException::withMessages([
                    "modules.{$index}.billing_cycle" => 'The selected billing cycle is invalid.',
                ]);
            }

            $existing = $existingAssignments->get($moduleId);

            $attributes = $this->moduleAttributes(
                $tenant,
                $module,
                $studentCount,
                $billingCycle,
                $selection['custom_amount'] ?? null,
                $selection['custom_per_student_price'] ?? null,
                $existing,
            );

            $assignment = $existing ?? new TenantModule();

            if ($assignment->trashed()) {
                $assignment->restore();
            }

            $assignment->forceFill([
                'tenant_id' => $tenant->id,
                'module_id' => $moduleId,
                ...$attributes,
            ])->save();
        }

        $tenant->moduleAssignments()
            ->whereNotIn('module_id', $moduleIds)
            ->delete();
    }

    private function moduleAttributes(
        Tenant $tenant,
        Module $module,
        int $studentCount,
        string $billingCycle,
        int|float|string|null $customAmount = null,
        int|float|string|null $customPerStudentPrice = null,
        ?TenantModule $existing = null,
    ): array {
        $now = Carbon::now();

        $sameBillingCycle = $existing
            && $existing->billing_cycle === $billingCycle
            && $existing->billing_start_date !== null
            && $existing->billing_end_date !== null;

        $billingStart = $sameBillingCycle
            ? $existing->billing_start_date
            : $now->copy();

        $billingEnd = $sameBillingCycle
            ? $existing->billing_end_date
            : $billingStart->copy()->addMonths(self::BILLING_PERIODS[$billingCycle]);

        $customAmount = $customAmount !== null
            ? $customAmount
            : ($existing?->custom_amount ?? $module->base_price);

        $customPerStudentPrice = $customPerStudentPrice !== null
            ? $customPerStudentPrice
            : ($existing?->custom_per_student_price ?? $module->per_student_price);

        if (!is_numeric($customAmount) || (float) $customAmount < 0) {
            throw ValidationException::withMessages([
                'modules' => 'Custom module amounts must be valid non-negative numbers.',
            ]);
        }

        if (!is_numeric($customPerStudentPrice) || (float) $customPerStudentPrice < 0) {
            throw ValidationException::withMessages([
                'modules' => 'Custom per-student prices must be valid non-negative numbers.',
            ]);
        }

        return [
            'student_count' => $studentCount,
            'status' => $this->moduleStatus($tenant->status),
            'billing_cycle' => $billingCycle,
            'custom_amount' => round((float) $customAmount, 2),
            'custom_per_student_price' => round((float) $customPerStudentPrice, 2),
            'activated_at' => $tenant->status === 'active'
                ? ($existing?->activated_at ?? $now)
                : null,
            'billing_start_date' => $billingStart,
            'billing_end_date' => $billingEnd,
        ];
    }

    private function moduleStatus(string $tenantStatus): string
    {
        return match ($tenantStatus) {
            'active' => 'active',
            'pending' => 'pending',
            'suspended' => 'suspended',
            'cancelled' => 'inactive',
            default => 'inactive',
        };
    }

    private function freshTenant(Tenant $tenant): Tenant
    {
        return $tenant->refresh()->load([
            'domains',
            'moduleAssignments.module',
        ]);
    }

    private function assertTransition(Tenant $tenant, string $to): void
    {
        if (!in_array($to, self::TRANSITIONS[$tenant->status] ?? [], true)) {
            throw DomainException::invalidTransition($tenant->status, $to);
        }
    }
}