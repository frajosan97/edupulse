<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\ChartOfAccount;
use App\Models\User;

class ChartOfAccountPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    /* ────────────────────────────────────────────────────────────────────
     | Chart-of-accounts CRUD
     | ──────────────────────────────────────────────────────────────────── */

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('chart-of-accounts.view');
    }

    public function view(User $user, ChartOfAccount $account): bool
    {
        return $user->hasPermissionTo('chart-of-accounts.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('chart-of-accounts.create');
    }

    public function update(User $user, ChartOfAccount $account): bool
    {
        return $user->hasPermissionTo('chart-of-accounts.update');
    }

    public function delete(User $user, ChartOfAccount $account): bool
    {
        return $user->hasPermissionTo('chart-of-accounts.delete');
    }

    public function restore(User $user, ChartOfAccount $account): bool
    {
        return $user->hasPermissionTo('chart-of-accounts.restore');
    }

    public function forceDelete(User $user, ChartOfAccount $account): bool
    {
        return $user->hasPermissionTo('chart-of-accounts.force_delete');
    }

    public function deleteAny(User $user): bool
    {
        return $user->hasPermissionTo('chart-of-accounts.delete');
    }

    public function restoreAny(User $user): bool
    {
        return $user->hasPermissionTo('chart-of-accounts.restore');
    }

    public function forceDeleteAny(User $user): bool
    {
        return $user->hasPermissionTo('chart-of-accounts.force_delete');
    }

    /* ────────────────────────────────────────────────────────────────────
     | Reporting & control
     |
     | These endpoints authorize against ChartOfAccount::class because the
     | reporting layer is "about" the chart of accounts / ledger. Adding
     | the methods here keeps policy resolution simple — no fake model
     | binding like `Activity::class => FinanceReportPolicy::class` needed.
     | ──────────────────────────────────────────────────────────────────── */

    public function viewLedger(User $user): bool
    {
        return $user->hasPermissionTo('ledger.view');
    }

    public function exportLedger(User $user): bool
    {
        return $user->hasPermissionTo('ledger.export');
    }

    public function viewTrialBalance(User $user): bool
    {
        return $user->hasPermissionTo('trial-balance.view');
    }

    public function exportTrialBalance(User $user): bool
    {
        return $user->hasPermissionTo('trial-balance.export');
    }

    public function viewReports(User $user): bool
    {
        return $user->hasPermissionTo('reports.view');
    }

    public function exportReports(User $user): bool
    {
        return $user->hasPermissionTo('reports.export');
    }

    public function viewAuditTrail(User $user): bool
    {
        return $user->hasPermissionTo('finance.audit');
    }

    public function reconcile(User $user): bool
    {
        return $user->hasPermissionTo('finance.reconcile');
    }

    public function closePeriod(User $user): bool
    {
        return $user->hasPermissionTo('finance.close');
    }
}