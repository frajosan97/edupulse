<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Faculty;
use App\Models\User;

class FacultyPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('view_faculties');
    }

    public function view(User $user, Faculty $m): bool
    {
        return $user->hasPermissionTo('view_faculties');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('create_faculties');
    }

    public function update(User $user, Faculty $m): bool
    {
        return $user->hasPermissionTo('edit_faculties');
    }

    public function delete(User $user, Faculty $m): bool
    {
        return $user->hasPermissionTo('delete_faculties');
    }

    public function restore(User $user, Faculty $m): bool
    {
        return $user->hasPermissionTo('restore_faculties');
    }

    public function forceDelete(User $user, Faculty $m): bool
    {
        return $user->hasPermissionTo('force_delete_faculties');
    }

    public function deleteAny(User $user): bool
    {
        return $user->hasPermissionTo('delete_faculties');
    }

    public function restoreAny(User $user): bool
    {
        return $user->hasPermissionTo('restore_faculties');
    }

    public function forceDeleteAny(User $user): bool
    {
        return $user->hasPermissionTo('force_delete_faculties');
    }
}