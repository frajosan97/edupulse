<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\GradingSystem;
use App\Models\User;

class GradingSystemPolicy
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
        return $user->hasPermissionTo('grading-systems.view');
    }

    public function view(User $user, GradingSystem $system): bool
    {
        return $user->hasPermissionTo('grading-systems.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('grading-systems.create');
    }

    public function update(User $user, GradingSystem $system): bool
    {
        return $user->hasPermissionTo('grading-systems.update');
    }

    public function delete(User $user, GradingSystem $system): bool
    {
        return $user->hasPermissionTo('grading-systems.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, GradingSystem $system): bool
    {
        return $user->hasPermissionTo('grading-systems.restore');
    }

    public function forceDelete(User $user, GradingSystem $system): bool
    {
        return $user->hasPermissionTo('grading-systems.delete');
    }
}