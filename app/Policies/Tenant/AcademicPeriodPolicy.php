<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\AcademicPeriod;
use App\Models\User;

class AcademicPeriodPolicy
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
        return $user->hasPermissionTo('academic-periods.view');
    }

    public function view(User $user, AcademicPeriod $model): bool
    {
        return $user->hasPermissionTo('academic-periods.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('academic-periods.create');
    }

    public function update(User $user, AcademicPeriod $model): bool
    {
        return $user->hasPermissionTo('academic-periods.update');
    }

    public function delete(User $user, AcademicPeriod $model): bool
    {
        return $user->hasPermissionTo('academic-periods.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, AcademicPeriod $model): bool
    {
        return $user->hasPermissionTo('academic-periods.restore');
    }

    public function forceDelete(User $user, AcademicPeriod $model): bool
    {
        return $user->hasPermissionTo('academic-periods.delete');
    }
}