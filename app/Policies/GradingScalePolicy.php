<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\GradingScale;
use App\Models\User;

class GradingScalePolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('view_grading_scales');
    }

    public function view(User $user, GradingScale $m): bool
    {
        return $user->hasPermissionTo('view_grading_scales');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('create_grading_scales');
    }

    public function update(User $user, GradingScale $m): bool
    {
        return $user->hasPermissionTo('edit_grading_scales');
    }

    public function delete(User $user, GradingScale $m): bool
    {
        return $user->hasPermissionTo('delete_grading_scales');
    }

    public function restore(User $user, GradingScale $m): bool
    {
        return $user->hasPermissionTo('restore_grading_scales');
    }

    public function forceDelete(User $user, GradingScale $m): bool
    {
        return $user->hasPermissionTo('force_delete_grading_scales');
    }

    public function deleteAny(User $user): bool
    {
        return $user->hasPermissionTo('delete_grading_scales');
    }

    public function restoreAny(User $user): bool
    {
        return $user->hasPermissionTo('restore_grading_scales');
    }

    public function forceDeleteAny(User $user): bool
    {
        return $user->hasPermissionTo('force_delete_grading_scales');
    }
}