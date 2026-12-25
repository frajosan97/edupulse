<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\PaymentMethod;
use App\Models\User;

class PaymentMethodPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('payment-methods.view');
    }

    public function view(User $user, PaymentMethod $method): bool
    {
        return $user->hasPermissionTo('payment-methods.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('payment-methods.create');
    }

    public function update(User $user, PaymentMethod $method): bool
    {
        return $user->hasPermissionTo('payment-methods.update');
    }

    public function delete(User $user, PaymentMethod $method): bool
    {
        return $user->hasPermissionTo('payment-methods.delete');
    }
}