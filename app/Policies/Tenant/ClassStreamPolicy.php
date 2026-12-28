<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\ClassStream;
use App\Models\User;

class ClassStreamPolicy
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
        return $user->hasPermissionTo('streams.view');
    }

    public function view(User $user, ClassStream $stream): bool
    {
        return $user->hasPermissionTo('streams.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('streams.create');
    }

    public function update(User $user, ClassStream $stream): bool
    {
        return $user->hasPermissionTo('streams.update');
    }

    public function delete(User $user, ClassStream $stream): bool
    {
        return $user->hasPermissionTo('streams.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, ClassStream $stream): bool
    {
        return $user->hasPermissionTo('streams.restore');
    }

    public function forceDelete(User $user, ClassStream $stream): bool
    {
        return $user->hasPermissionTo('streams.delete');
    }
}