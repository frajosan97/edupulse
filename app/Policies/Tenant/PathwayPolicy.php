<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\Pathway;
use App\Models\User;

class PathwayPolicy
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
        return $user->hasPermissionTo('pathways.view');
    }

    public function view(User $user, Pathway $pathway): bool
    {
        return $user->hasPermissionTo('pathways.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('pathways.create');
    }

    public function update(User $user, Pathway $pathway): bool
    {
        return $user->hasPermissionTo('pathways.update');
    }

    public function delete(User $user, Pathway $pathway): bool
    {
        return $user->hasPermissionTo('pathways.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, Pathway $pathway): bool
    {
        return $user->hasPermissionTo('pathways.restore');
    }

    public function forceDelete(User $user, Pathway $pathway): bool
    {
        return $user->hasPermissionTo('pathways.delete');
    }
}