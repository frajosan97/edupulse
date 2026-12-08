<?php

namespace App\Policies;

use App\Models\Programme;
use App\Models\User;

class ProgrammePolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('view_programmes');
    }
    public function view(User $user, Programme $m): bool
    {
        return $user->hasPermissionTo('view_programmes');
    }
    public function create(User $user): bool
    {
        return $user->hasPermissionTo('create_programmes');
    }
    public function update(User $user, Programme $m): bool
    {
        return $user->hasPermissionTo('edit_programmes');
    }
    public function delete(User $user, Programme $m): bool
    {
        return $user->hasPermissionTo('delete_programmes');
    }
    public function restore(User $user, Programme $m): bool
    {
        return $user->hasPermissionTo('restore_programmes');
    }
    public function forceDelete(User $user, Programme $m): bool
    {
        return $user->hasPermissionTo('force_delete_programmes');
    }
    public function deleteAny(User $user): bool
    {
        return $user->hasPermissionTo('delete_programmes');
    }
    public function restoreAny(User $user): bool
    {
        return $user->hasPermissionTo('restore_programmes');
    }
    public function forceDeleteAny(User $user): bool
    {
        return $user->hasPermissionTo('force_delete_programmes');
    }
}