<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\AcademicYear;
use App\Models\User;

class AcademicYearPolicy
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
        return $user->hasPermissionTo('academic-years.view');
    }

    public function view(User $user, AcademicYear $model): bool
    {
        return $user->hasPermissionTo('academic-years.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('academic-years.create');
    }

    public function update(User $user, AcademicYear $model): bool
    {
        return $user->hasPermissionTo('academic-years.update');
    }

    public function delete(User $user, AcademicYear $model): bool
    {
        return $user->hasPermissionTo('academic-years.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, AcademicYear $model): bool
    {
        return $user->hasPermissionTo('academic-years.restore');
    }

    public function forceDelete(User $user, AcademicYear $model): bool
    {
        return $user->hasPermissionTo('academic-years.delete');
    }
}