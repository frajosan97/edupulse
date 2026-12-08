<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\School;
use App\Models\User;

class SchoolPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('view_schools');
    }

    public function view(User $user, School $m): bool
    {
        return $user->hasPermissionTo('view_schools');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('create_schools');
    }

    public function update(User $user, School $m): bool
    {
        return $user->hasPermissionTo('edit_schools');
    }

    public function delete(User $user, School $m): bool
    {
        return $user->hasPermissionTo('delete_schools');
    }

    public function restore(User $user, School $m): bool
    {
        return $user->hasPermissionTo('restore_schools');
    }

    public function forceDelete(User $user, School $m): bool
    {
        return $user->hasPermissionTo('force_delete_schools');
    }

    public function deleteAny(User $user): bool
    {
        return $user->hasPermissionTo('delete_schools');
    }

    public function restoreAny(User $user): bool
    {
        return $user->hasPermissionTo('restore_schools');
    }

    public function forceDeleteAny(User $user): bool
    {
        return $user->hasPermissionTo('force_delete_schools');
    }
}