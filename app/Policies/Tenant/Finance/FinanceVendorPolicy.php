<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\FinanceVendor;
use App\Models\User;

class FinanceVendorPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('suppliers.view');
    }

    public function view(User $user, FinanceVendor $vendor): bool
    {
        return $user->hasPermissionTo('suppliers.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('suppliers.create');
    }

    public function update(User $user, FinanceVendor $vendor): bool
    {
        return $user->hasPermissionTo('suppliers.update');
    }

    public function delete(User $user, FinanceVendor $vendor): bool
    {
        return $user->hasPermissionTo('suppliers.delete');
    }
}