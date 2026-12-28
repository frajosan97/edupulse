<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\User;

class UserPolicy
{
    /**
     * Admins bypass all checks EXCEPT self-deletion.
     *
     */
    public function before(User $user, string $ability): ?bool
    {
        if ($user->isAdmin && !in_array($ability, ['delete', 'forceDelete', 'deleteAny', 'forceDeleteAny',], true)) {
            return true;
        }

        return null;
    }

    /* -----------------------------------------------------------------
     | Read
     |-----------------------------------------------------------------*/

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('users.view');
    }

    public function view(User $user, User $model): bool
    {
        return $user->hasPermissionTo('users.view')
            || $user->is($model);
    }

    /* -----------------------------------------------------------------
     | Write
     |-----------------------------------------------------------------*/

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('users.create');
    }

    public function update(User $user, User $model): bool
    {
        return $user->hasPermissionTo('users.update')
            && $model->hasAnyRole(User::STAFF_ROLES);
    }

    public function delete(User $user, User $model): bool
    {
        return $user->hasPermissionTo('users.delete')
            && !$user->is($model)
            && $model->hasAnyRole(User::STAFF_ROLES);
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, User $model): bool
    {
        return $user->hasPermissionTo('users.restore')
            && $model->hasAnyRole(User::STAFF_ROLES);
    }

    public function forceDelete(User $user, User $model): bool
    {
        return $user->hasPermissionTo('users.delete')
            && !$user->is($model)
            && $model->hasAnyRole(User::STAFF_ROLES);
    }

    /* -----------------------------------------------------------------
     | Bulk actions (custom abilities — called by controllers, not by
     | Laravel's bulk-delete internals
     |-----------------------------------------------------------------*/

    public function updateAny(User $user): bool
    {
        return $user->hasPermissionTo('users.update');
    }

    public function deleteAny(User $user): bool
    {
        return $user->hasPermissionTo('users.delete');
    }

    public function restoreAny(User $user): bool
    {
        return $user->hasPermissionTo('users.restore');
    }

    public function forceDeleteAny(User $user): bool
    {
        return $user->hasPermissionTo('users.delete');
    }
}