<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\Department;
use App\Models\User;

class DepartmentPolicy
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
        return $user->hasPermissionTo('departments.view');
    }

    public function view(User $user, Department $department): bool
    {
        return $user->hasPermissionTo('departments.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('departments.create');
    }

    public function update(User $user, Department $department): bool
    {
        return $user->hasPermissionTo('departments.update');
    }

    public function delete(User $user, Department $department): bool
    {
        return $user->hasPermissionTo('departments.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, Department $department): bool
    {
        return $user->hasPermissionTo('departments.restore');
    }

    public function forceDelete(User $user, Department $department): bool
    {
        return $user->hasPermissionTo('departments.delete');
    }
}