<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\ClassModel;
use App\Models\User;

class ClassModelPolicy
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
        return $user->hasPermissionTo('classes.view');
    }

    public function view(User $user, ClassModel $class): bool
    {
        return $user->hasPermissionTo('classes.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('classes.create');
    }

    public function update(User $user, ClassModel $class): bool
    {
        return $user->hasPermissionTo('classes.update');
    }

    public function delete(User $user, ClassModel $class): bool
    {
        return $user->hasPermissionTo('classes.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, ClassModel $class): bool
    {
        return $user->hasPermissionTo('classes.restore');
    }

    public function forceDelete(User $user, ClassModel $class): bool
    {
        return $user->hasPermissionTo('classes.delete');
    }
}