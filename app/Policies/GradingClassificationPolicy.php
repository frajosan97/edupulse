<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\GradingClassification;
use App\Models\User;

class GradingClassificationPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('view_grading_classifications');
    }

    public function view(User $user, GradingClassification $m): bool
    {
        return $user->hasPermissionTo('view_grading_classifications');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('create_grading_classifications');
    }

    public function update(User $user, GradingClassification $m): bool
    {
        return $user->hasPermissionTo('edit_grading_classifications');
    }

    public function delete(User $user, GradingClassification $m): bool
    {
        return $user->hasPermissionTo('delete_grading_classifications');
    }

    public function restore(User $user, GradingClassification $m): bool
    {
        return $user->hasPermissionTo('restore_grading_classifications');
    }

    public function forceDelete(User $user, GradingClassification $m): bool
    {
        return $user->hasPermissionTo('force_delete_grading_classifications');
    }

    public function deleteAny(User $user): bool
    {
        return $user->hasPermissionTo('delete_grading_classifications');
    }

    public function restoreAny(User $user): bool
    {
        return $user->hasPermissionTo('restore_grading_classifications');
    }

    public function forceDeleteAny(User $user): bool
    {
        return $user->hasPermissionTo('force_delete_grading_classifications');
    }
}