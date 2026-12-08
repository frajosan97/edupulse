<?php

declare(strict_types=1);

namespace App\Policies\Landlord;

use App\Models\Landlord\Tenant;
use App\Models\User;

class TenantPolicy
{
    public function before(User $user, string $ability): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->can('view tenants');
    }

    public function view(User $user, Tenant $tenant): bool
    {
        return $user->can('view tenants');
    }

    public function create(User $user): bool
    {
        return $user->can('create tenants');
    }

    public function update(User $user, Tenant $tenant): bool
    {
        return $user->can('edit tenants') && $tenant->status !== 'cancelled';
    }

    public function delete(User $user, Tenant $tenant): bool
    {
        return $user->can('delete tenants');
    }

    public function restore(User $user, Tenant $tenant): bool
    {
        return $user->can('restore tenants');
    }

    public function activate(User $user, Tenant $tenant): bool
    {
        return $user->can('manage tenant lifecycle')
            && in_array($tenant->status, ['pending', 'suspended'], true);
    }

    public function suspend(User $user, Tenant $tenant): bool
    {
        return $user->can('manage tenant lifecycle') && $tenant->status === 'active';
    }

    public function resume(User $user, Tenant $tenant): bool
    {
        return $user->can('manage tenant lifecycle') && $tenant->status === 'suspended';
    }

    public function cancel(User $user, Tenant $tenant): bool
    {
        return $user->can('manage tenant lifecycle')
            && in_array($tenant->status, ['pending', 'active', 'suspended'], true);
    }
}