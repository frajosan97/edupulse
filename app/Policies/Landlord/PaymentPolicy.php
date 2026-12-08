<?php

declare(strict_types=1);

namespace App\Policies\Landlord;

use App\Models\Landlord\Payment;
use App\Models\User;

class PaymentPolicy
{
    public function before(User $user, string $ability): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->can('view payments');
    }

    public function view(User $user, Payment $payment): bool
    {
        return $user->can('view payments');
    }

    public function create(User $user): bool
    {
        return $user->can('create payments');
    }

    public function update(User $user, Payment $payment): bool
    {
        return $user->can('edit payments') && $payment->status === 'pending';
    }

    public function delete(User $user, Payment $payment): bool
    {
        return $user->can('delete payments') && $payment->status === 'pending';
    }

    public function complete(User $user, Payment $payment): bool
    {
        return $user->can('reconcile payments') && $payment->status === 'pending';
    }

    public function fail(User $user, Payment $payment): bool
    {
        return $user->can('reconcile payments') && $payment->status === 'pending';
    }

    public function refund(User $user, Payment $payment): bool
    {
        return $user->can('refund payments') && $payment->status === 'completed';
    }
}