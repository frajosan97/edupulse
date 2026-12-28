<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\GradingScale;
use App\Models\User;

class GradingScalePolicy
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
        return $user->hasPermissionTo('grading-scales.view');
    }

    public function view(User $user, GradingScale $scale): bool
    {
        return $user->hasPermissionTo('grading-scales.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('grading-scales.create');
    }

    public function update(User $user, GradingScale $scale): bool
    {
        return $user->hasPermissionTo('grading-scales.update');
    }

    public function delete(User $user, GradingScale $scale): bool
    {
        return $user->hasPermissionTo('grading-scales.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, GradingScale $scale): bool
    {
        return $user->hasPermissionTo('grading-scales.restore');
    }

    public function forceDelete(User $user, GradingScale $scale): bool
    {
        return $user->hasPermissionTo('grading-scales.delete');
    }
}