<?php

declare(strict_types=1);

namespace App\Policies\Landlord;

use App\Models\Landlord\Module;
use App\Models\User;

class ModulePolicy
{
    /**
     * Administrators can perform any module action.
     */
    public function before(User $user, string $ability): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->can('view modules');
    }

    public function view(User $user, Module $module): bool
    {
        return $user->can('view modules');
    }

    public function create(User $user): bool
    {
        return $user->can('create modules');
    }

    public function update(User $user, Module $module): bool
    {
        return $user->can('edit modules');
    }

    public function delete(User $user, Module $module): bool
    {
        if (!$user->can('delete modules')) {
            return false;
        }

        if ($module->tenants()->exists()) {
            return false;
        }

        if ($module->invoiceItems()->exists()) {
            return false;
        }

        return true;
    }

    public function restore(User $user, Module $module): bool
    {
        return $user->can('restore modules');
    }

    public function forceDelete(User $user, Module $module): bool
    {
        if (!$user->can('force delete modules')) {
            return false;
        }

        return !$module->tenants()->exists()
            && !$module->invoiceItems()->exists();
    }

    public function toggleStatus(User $user, Module $module): bool
    {
        return $user->can('toggle module status');
    }

    public function export(User $user): bool
    {
        return $user->can('export modules');
    }
}
