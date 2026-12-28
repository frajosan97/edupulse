<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\Course;
use App\Models\User;

class CoursePolicy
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
        return $user->hasPermissionTo('courses.view');
    }

    public function view(User $user, Course $course): bool
    {
        return $user->hasPermissionTo('courses.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('courses.create');
    }

    public function update(User $user, Course $course): bool
    {
        return $user->hasPermissionTo('courses.update');
    }

    public function delete(User $user, Course $course): bool
    {
        return $user->hasPermissionTo('courses.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, Course $course): bool
    {
        return $user->hasPermissionTo('courses.restore');
    }

    public function forceDelete(User $user, Course $course): bool
    {
        return $user->hasPermissionTo('courses.delete');
    }
}