<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\Faculty;
use App\Models\User;

class FacultyPolicy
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
        return $user->hasPermissionTo('faculties.view');
    }

    public function view(User $user, Faculty $faculty): bool
    {
        return $user->hasPermissionTo('faculties.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('faculties.create');
    }

    public function update(User $user, Faculty $faculty): bool
    {
        return $user->hasPermissionTo('faculties.update');
    }

    public function delete(User $user, Faculty $faculty): bool
    {
        return $user->hasPermissionTo('faculties.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, Faculty $faculty): bool
    {
        return $user->hasPermissionTo('faculties.restore');
    }

    public function forceDelete(User $user, Faculty $faculty): bool
    {
        return $user->hasPermissionTo('faculties.delete');
    }
}