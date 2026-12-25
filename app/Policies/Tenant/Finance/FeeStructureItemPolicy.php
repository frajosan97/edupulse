<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\FeeStructure;
use App\Models\FeeStructureItem;
use App\Models\User;

class FeeStructureItemPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('fee-structures.view');
    }

    public function view(User $user, FeeStructureItem $item): bool
    {
        return $user->hasPermissionTo('fee-structures.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('fee-structures.create');
    }

    public function update(User $user, FeeStructureItem $item): bool
    {
        return $user->hasPermissionTo('fee-structures.update');
    }

    public function delete(User $user, FeeStructureItem $item): bool
    {
        return $user->hasPermissionTo('fee-structures.delete');
    }
}