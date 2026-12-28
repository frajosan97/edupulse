<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\Subject;
use App\Models\User;

class SubjectPolicy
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
        return $user->hasPermissionTo('subjects.view');
    }

    public function view(User $user, Subject $subject): bool
    {
        return $user->hasPermissionTo('subjects.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('subjects.create');
    }

    public function update(User $user, Subject $subject): bool
    {
        return $user->hasPermissionTo('subjects.update');
    }

    public function delete(User $user, Subject $subject): bool
    {
        return $user->hasPermissionTo('subjects.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, Subject $subject): bool
    {
        return $user->hasPermissionTo('subjects.restore');
    }

    public function forceDelete(User $user, Subject $subject): bool
    {
        return $user->hasPermissionTo('subjects.delete');
    }
}