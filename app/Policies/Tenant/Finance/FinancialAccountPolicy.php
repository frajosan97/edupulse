<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\FinancialAccount;
use App\Models\User;

class FinancialAccountPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('financial-accounts.view');
    }

    public function view(User $user, FinancialAccount $account): bool
    {
        return $user->hasPermissionTo('financial-accounts.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('financial-accounts.create');
    }

    public function update(User $user, FinancialAccount $account): bool
    {
        return $user->hasPermissionTo('financial-accounts.update');
    }

    public function delete(User $user, FinancialAccount $account): bool
    {
        return $user->hasPermissionTo('financial-accounts.delete');
    }
}