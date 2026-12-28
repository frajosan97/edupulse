<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\GradingClassification;
use App\Models\User;

class GradingClassificationPolicy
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
        return $user->hasPermissionTo('grading-classifications.view');
    }

    public function view(User $user, GradingClassification $classification): bool
    {
        return $user->hasPermissionTo('grading-classifications.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('grading-classifications.create');
    }

    public function update(User $user, GradingClassification $classification): bool
    {
        return $user->hasPermissionTo('grading-classifications.update');
    }

    public function delete(User $user, GradingClassification $classification): bool
    {
        return $user->hasPermissionTo('grading-classifications.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, GradingClassification $classification): bool
    {
        return $user->hasPermissionTo('grading-classifications.restore');
    }

    public function forceDelete(User $user, GradingClassification $classification): bool
    {
        return $user->hasPermissionTo('grading-classifications.delete');
    }
}