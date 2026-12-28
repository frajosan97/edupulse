<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\Unit;
use App\Models\User;

class UnitPolicy
{
    /**
     * Admins bypass all checks.
     */
    public function before(User $user, string $ability): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('units.view');
    }

    public function view(User $user, Unit $unit): bool
    {
        return $user->hasPermissionTo('units.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('units.create');
    }

    public function update(User $user, Unit $unit): bool
    {
        return $user->hasPermissionTo('units.update');
    }

    public function delete(User $user, Unit $unit): bool
    {
        return $user->hasPermissionTo('units.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, Unit $unit): bool
    {
        return $user->hasPermissionTo('units.restore');
    }

    public function forceDelete(User $user, Unit $unit): bool
    {
        return $user->hasPermissionTo('units.delete');
    }
}