<?php

declare(strict_types=1);

namespace App\Policies\Landlord;

use App\Models\Landlord\Invoice;
use App\Models\User;

class InvoicePolicy
{
    public function before(User $user, string $ability): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->can('view invoices');
    }

    public function view(User $user, Invoice $invoice): bool
    {
        return $user->can('view invoices');
    }

    public function create(User $user): bool
    {
        return $user->can('create invoices');
    }

    public function update(User $user, Invoice $invoice): bool
    {
        return $user->can('edit invoices')
            && !in_array($invoice->status, ['paid', 'cancelled'], true);
    }

    public function delete(User $user, Invoice $invoice): bool
    {
        return $user->can('delete invoices') && $invoice->status === 'draft';
    }

    public function issue(User $user, Invoice $invoice): bool
    {
        return $user->can('issue invoices') && $invoice->status === 'draft';
    }

    public function cancel(User $user, Invoice $invoice): bool
    {
        return $user->can('cancel invoices')
            && !in_array($invoice->status, ['paid', 'cancelled'], true);
    }
}