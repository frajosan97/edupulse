<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Stream;
use App\Models\User;

class StreamPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('view_streams');
    }
    public function view(User $user, Stream $m): bool
    {
        return $user->hasPermissionTo('view_streams');
    }
    public function create(User $user): bool
    {
        return $user->hasPermissionTo('create_streams');
    }
    public function update(User $user, Stream $m): bool
    {
        return $user->hasPermissionTo('edit_streams');
    }
    public function delete(User $user, Stream $m): bool
    {
        return $user->hasPermissionTo('delete_streams');
    }
}