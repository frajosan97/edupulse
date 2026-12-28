<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\Curriculum;
use App\Models\User;

class CurriculumPolicy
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
        return $user->hasPermissionTo('curricula.view');
    }

    public function view(User $user, Curriculum $curriculum): bool
    {
        return $user->hasPermissionTo('curricula.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('curricula.create');
    }

    public function update(User $user, Curriculum $curriculum): bool
    {
        return $user->hasPermissionTo('curricula.update');
    }

    public function delete(User $user, Curriculum $curriculum): bool
    {
        return $user->hasPermissionTo('curricula.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, Curriculum $curriculum): bool
    {
        return $user->hasPermissionTo('curricula.restore');
    }

    public function forceDelete(User $user, Curriculum $curriculum): bool
    {
        return $user->hasPermissionTo('curricula.delete');
    }
}