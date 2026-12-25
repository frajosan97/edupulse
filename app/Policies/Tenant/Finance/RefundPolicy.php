<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\Refund;
use App\Models\User;

class RefundPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('refunds.view');
    }

    public function view(User $user, Refund $refund): bool
    {
        return $user->hasPermissionTo('refunds.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('refunds.create');
    }

    public function update(User $user, Refund $refund): bool
    {
        return $user->hasPermissionTo('refunds.update');
    }

    public function delete(User $user, Refund $refund): bool
    {
        return $user->hasPermissionTo('refunds.delete');
    }

    public function approve(User $user, Refund $refund): bool
    {
        return $user->hasPermissionTo('refunds.approve')
            && $refund->status === 'pending';
    }

    public function reject(User $user, Refund $refund): bool
    {
        return $user->hasPermissionTo('refunds.reject')
            && $refund->status === 'pending';
    }

    public function process(User $user, Refund $refund): bool
    {
        return $user->hasPermissionTo('refunds.process')
            && $refund->status === 'approved';
    }

    public function cancel(User $user, Refund $refund): bool
    {
        return $user->hasPermissionTo('refunds.cancel')
            && in_array($refund->status, ['pending', 'approved'], true);
    }
}