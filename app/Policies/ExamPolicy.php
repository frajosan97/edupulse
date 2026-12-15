<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Exam;
use App\Models\User;

class ExamPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('examinations.view');
    }
    public function view(User $user, Exam $m): bool
    {
        return $user->hasPermissionTo('examinations.view');
    }
    public function create(User $user): bool
    {
        return $user->hasPermissionTo('examinations.create');
    }
    public function update(User $user, Exam $m): bool
    {
        return $user->hasPermissionTo('examinations.update');
    }
    public function delete(User $user, Exam $m): bool
    {
        return $user->hasPermissionTo('examinations.delete');
    }
    public function publish(User $user, Exam $m): bool
    {
        return $user->hasPermissionTo('examinations.publish');
    }
}