<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\FeeInvoice;
use App\Models\User;

class FeeInvoicePolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('invoices.view');
    }

    public function view(User $user, FeeInvoice $invoice): bool
    {
        return $user->hasPermissionTo('invoices.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('invoices.create');
    }

    public function update(User $user, FeeInvoice $invoice): bool
    {
        return $user->hasPermissionTo('invoices.update');
    }

    public function delete(User $user, FeeInvoice $invoice): bool
    {
        return $user->hasPermissionTo('invoices.delete');
    }

    public function issue(User $user, FeeInvoice $invoice): bool
    {
        return $user->hasPermissionTo('invoices.issue');
    }

    public function cancel(User $user, FeeInvoice $invoice): bool
    {
        return $user->hasPermissionTo('invoices.cancel');
    }

    public function bulkCancel(User $user): bool
    {
        return $user->hasPermissionTo('invoices.cancel');
    }
}