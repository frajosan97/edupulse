<?php

namespace App\Policies;

use App\Models\Course;
use App\Models\User;

class CoursePolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('view_courses');
    }
    public function view(User $user, Course $m): bool
    {
        return $user->hasPermissionTo('view_courses');
    }
    public function create(User $user): bool
    {
        return $user->hasPermissionTo('create_courses');
    }
    public function update(User $user, Course $m): bool
    {
        return $user->hasPermissionTo('edit_courses');
    }
    public function delete(User $user, Course $m): bool
    {
        return $user->hasPermissionTo('delete_courses');
    }
    public function restore(User $user, Course $m): bool
    {
        return $user->hasPermissionTo('restore_courses');
    }
    public function forceDelete(User $user, Course $m): bool
    {
        return $user->hasPermissionTo('force_delete_courses');
    }
    public function deleteAny(User $user): bool
    {
        return $user->hasPermissionTo('delete_courses');
    }
    public function restoreAny(User $user): bool
    {
        return $user->hasPermissionTo('restore_courses');
    }
    public function forceDeleteAny(User $user): bool
    {
        return $user->hasPermissionTo('force_delete_courses');
    }
}