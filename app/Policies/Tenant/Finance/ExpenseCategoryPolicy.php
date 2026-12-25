<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\ExpenseCategory;
use App\Models\User;

class ExpenseCategoryPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('expense-categories.view');
    }

    public function view(User $user, ExpenseCategory $category): bool
    {
        return $user->hasPermissionTo('expense-categories.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('expense-categories.create');
    }

    public function update(User $user, ExpenseCategory $category): bool
    {
        return $user->hasPermissionTo('expense-categories.update');
    }

    public function delete(User $user, ExpenseCategory $category): bool
    {
        return $user->hasPermissionTo('expense-categories.delete');
    }
}