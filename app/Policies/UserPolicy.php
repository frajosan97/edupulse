<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    /**
     * Admins bypass all checks EXCEPT self-deletion.
     *
     * The `delete` ability is handled explicitly so an admin cannot
     * soft-delete their own account even though they bypass everything else.
     */
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isAdmin && $ability !== 'delete') {
            return true;
        }

        return null;
    }

    /* ---------------------------------------------------------------------
     | Read
     |--------------------------------------------------------------------- */

    public function viewAny(User $user): bool
    {
        return $user->isAdmin;
    }

    public function view(User $user, User $model): bool
    {
        return $user->isAdmin || $user->is($model);
    }

    /* ---------------------------------------------------------------------
     | Write (target must be staff)
     |--------------------------------------------------------------------- */

    public function create(User $user): bool
    {
        return $user->isAdmin;
    }

    public function update(User $user, User $model): bool
    {
        return $user->isAdmin
            && $model->hasAnyRole(User::STAFF_ROLES);
    }

    public function delete(User $user, User $model): bool
    {
        return $user->isAdmin
            && !$user->is($model)
            && $model->hasAnyRole(User::STAFF_ROLES);
    }

    /* ---------------------------------------------------------------------
     | Soft-delete lifecycle
     |--------------------------------------------------------------------- */

    public function restore(User $user, User $model): bool
    {
        return $user->isAdmin
            && $model->hasAnyRole(User::STAFF_ROLES);
    }

    public function forceDelete(User $user, User $model): bool
    {
        return $user->isAdmin
            && !$user->is($model)
            && $model->hasAnyRole(User::STAFF_ROLES);
    }

    /* ---------------------------------------------------------------------
     | Bulk (used by StaffController::index can{} block)
     |--------------------------------------------------------------------- */

    public function updateAny(User $user): bool
    {
        return $user->isAdmin;
    }

    public function deleteAny(User $user): bool
    {
        return $user->isAdmin;
    }

    public function restoreAny(User $user): bool
    {
        return $user->isAdmin;
    }

    public function forceDeleteAny(User $user): bool
    {
        return $user->isAdmin;
    }
}