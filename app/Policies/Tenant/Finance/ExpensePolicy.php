<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\Expense;
use App\Models\User;

class ExpensePolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('expenses.view');
    }

    public function view(User $user, Expense $expense): bool
    {
        return $user->hasPermissionTo('expenses.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('expenses.create');
    }

    public function update(User $user, Expense $expense): bool
    {
        return $user->hasPermissionTo('expenses.update')
            && in_array($expense->status, ['draft', 'pending'], true);
    }

    public function approve(User $user, Expense $expense): bool
    {
        return $user->hasPermissionTo('expenses.approve')
            && in_array($expense->status, ['draft', 'pending'], true);
    }

    public function pay(User $user, Expense $expense): bool
    {
        return $user->hasPermissionTo('expenses.approve')
            && in_array($expense->status, ['approved', 'partially_paid'], true);
    }

    public function delete(User $user, Expense $expense): bool
    {
        return $user->hasPermissionTo('expenses.delete')
            && in_array($expense->status, ['draft', 'pending'], true);
    }

    public function cancel(User $user, Expense $expense): bool
    {
        return $user->hasPermissionTo('expenses.update')
            && !in_array($expense->status, ['paid', 'cancelled'], true);
    }
}