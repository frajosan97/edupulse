<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\StudentCredit;
use App\Models\User;

class StudentCreditPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('student-credits.view');
    }

    public function view(User $user, StudentCredit $credit): bool
    {
        return $user->hasPermissionTo('student-credits.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('student-credits.create');
    }

    public function update(User $user, StudentCredit $credit): bool
    {
        return $user->hasPermissionTo('student-credits.update');
    }

    public function apply(User $user, StudentCredit $credit): bool
    {
        return $user->hasPermissionTo('student-credits.allocate')
            && $credit->balance > 0
            && $credit->status !== 'cancelled';
    }

    public function cancel(User $user, StudentCredit $credit): bool
    {
        return $user->hasPermissionTo('student-credits.cancel')
            && $credit->amount_used == 0
            && $credit->amount_refunded == 0
            && $credit->status !== 'cancelled';
    }
}