<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\FeeCategory;
use App\Models\User;

class FeeCategoryPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('fee-categories.view');
    }

    public function view(User $user, FeeCategory $category): bool
    {
        return $user->hasPermissionTo('fee-categories.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('fee-categories.create');
    }

    public function update(User $user, FeeCategory $category): bool
    {
        return $user->hasPermissionTo('fee-categories.update');
    }

    public function delete(User $user, FeeCategory $category): bool
    {
        return $user->hasPermissionTo('fee-categories.delete');
    }
}