<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\Student;
use App\Models\User;

class StudentPolicy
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
        return $user->hasPermissionTo('students.view');
    }

    public function view(User $user, Student $student): bool
    {
        return $user->hasPermissionTo('students.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('students.create');
    }

    public function update(User $user, Student $student): bool
    {
        return $user->hasPermissionTo('students.update');
    }

    public function delete(User $user, Student $student): bool
    {
        return $user->hasPermissionTo('students.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, Student $student): bool
    {
        return $user->hasPermissionTo('students.restore');
    }

    public function forceDelete(User $user, Student $student): bool
    {
        return $user->hasPermissionTo('students.delete');
    }

    /* -----------------------------------------------------------------
     | Bulk Actions
     |-----------------------------------------------------------------*/

    public function updateAny(User $user): bool
    {
        return $user->hasPermissionTo('students.update');
    }

    public function deleteAny(User $user): bool
    {
        return $user->hasPermissionTo('students.delete');
    }

    public function restoreAny(User $user): bool
    {
        return $user->hasPermissionTo('students.restore');
    }

    public function forceDeleteAny(User $user): bool
    {
        return $user->hasPermissionTo('students.delete');
    }
}