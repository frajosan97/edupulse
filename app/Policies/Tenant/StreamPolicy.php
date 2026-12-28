<?php

declare(strict_types=1);

namespace App\Policies\Tenant;

use App\Models\Stream;
use App\Models\User;

class StreamPolicy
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

    public function view(User $user, Stream $stream): bool
    {
        return $user->hasPermissionTo('streams.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('streams.create');
    }

    public function update(User $user, Stream $stream): bool
    {
        return $user->hasPermissionTo('streams.update');
    }

    public function delete(User $user, Stream $stream): bool
    {
        return $user->hasPermissionTo('streams.delete');
    }

    /* -----------------------------------------------------------------
     | Soft deletes
     |-----------------------------------------------------------------*/

    public function restore(User $user, Stream $stream): bool
    {
        return $user->hasPermissionTo('streams.restore');
    }

    public function forceDelete(User $user, Stream $stream): bool
    {
        return $user->hasPermissionTo('streams.delete');
    }
}