<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\School;
use App\Models\User;

class SchoolPolicy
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
        return $user->hasPermissionTo('schools.view');
    }

    public function view(User $user, School $school): bool
    {
        return $user->hasPermissionTo('schools.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('schools.create');
    }

    public function update(User $user, School $school): bool
    {
        return $user->hasPermissionTo('schools.update');
    }

    public function delete(User $user, School $school): bool
    {
        return $user->hasPermissionTo('schools.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, School $school): bool
    {
        return $user->hasPermissionTo('schools.restore');
    }

    public function forceDelete(User $user, School $school): bool
    {
        return $user->hasPermissionTo('schools.delete');
    }
}