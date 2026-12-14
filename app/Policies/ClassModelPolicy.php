<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\ClassModel;
use App\Models\User;

class ClassModelPolicy
{
    /**
     * Administrators bypass all policy authorization checks.
     */
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('view_classes');
    }

    public function view(User $user, ClassModel $class): bool
    {
        return $user->hasPermissionTo('view_classes');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('create_classes');
    }

    public function update(User $user, ClassModel $class): bool
    {
        return $user->hasPermissionTo('edit_classes');
    }

    public function delete(User $user, ClassModel $class): bool
    {
        return $user->hasPermissionTo('delete_classes');
    }
}
