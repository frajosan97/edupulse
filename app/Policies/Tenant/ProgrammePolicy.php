<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\Programme;
use App\Models\User;

class ProgrammePolicy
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
        return $user->hasPermissionTo('programmes.view');
    }

    public function view(User $user, Programme $programme): bool
    {
        return $user->hasPermissionTo('programmes.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('programmes.create');
    }

    public function update(User $user, Programme $programme): bool
    {
        return $user->hasPermissionTo('programmes.update');
    }

    public function delete(User $user, Programme $programme): bool
    {
        return $user->hasPermissionTo('programmes.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, Programme $programme): bool
    {
        return $user->hasPermissionTo('programmes.restore');
    }

    public function forceDelete(User $user, Programme $programme): bool
    {
        return $user->hasPermissionTo('programmes.delete');
    }
}