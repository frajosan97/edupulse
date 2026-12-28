<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\Exam;
use App\Models\User;

class ExamPolicy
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
        return $user->hasPermissionTo('examinations.view');
    }

    public function view(User $user, Exam $exam): bool
    {
        return $user->hasPermissionTo('examinations.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('examinations.create');
    }

    public function update(User $user, Exam $exam): bool
    {
        return $user->hasPermissionTo('examinations.update');
    }

    public function delete(User $user, Exam $exam): bool
    {
        return $user->hasPermissionTo('examinations.delete');
    }

    /* -----------------------------------------------------------------
     | Lifecycle
     |-----------------------------------------------------------------*/

    public function publish(User $user, Exam $exam): bool
    {
        return $user->hasPermissionTo('examinations.publish');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, Exam $exam): bool
    {
        return $user->hasPermissionTo('examinations.restore');
    }

    public function forceDelete(User $user, Exam $exam): bool
    {
        return $user->hasPermissionTo('examinations.delete');
    }
}