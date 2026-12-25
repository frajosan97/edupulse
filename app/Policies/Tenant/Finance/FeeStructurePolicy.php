<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\FeeStructure;
use App\Models\User;

class FeeStructurePolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('fee-structures.view');
    }

    public function view(User $user, FeeStructure $structure): bool
    {
        return $user->hasPermissionTo('fee-structures.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('fee-structures.create');
    }

    public function update(User $user, FeeStructure $structure): bool
    {
        return $user->hasPermissionTo('fee-structures.update');
    }

    public function delete(User $user, FeeStructure $structure): bool
    {
        return $user->hasPermissionTo('fee-structures.delete');
    }
}