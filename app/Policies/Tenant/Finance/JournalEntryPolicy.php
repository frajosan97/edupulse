<?php

declare(strict_types=1);

namespace App\Policies\Tenant\Finance;

use App\Models\JournalEntry;
use App\Models\User;

class JournalEntryPolicy
{
    public function before(User $user): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('journal-entries.view');
    }

    public function view(User $user, JournalEntry $entry): bool
    {
        return $user->hasPermissionTo('journal-entries.view');
    }

    public function create(User $user): bool
    {
        return $user->hasPermissionTo('journal-entries.create');
    }

    public function update(User $user, JournalEntry $entry): bool
    {
        return $user->hasPermissionTo('journal-entries.update');
    }

    public function delete(User $user, JournalEntry $entry): bool
    {
        return $user->hasPermissionTo('journal-entries.delete');
    }

    public function post(User $user, JournalEntry $entry): bool
    {
        return $user->hasPermissionTo('journal-entries.post');
    }

    public function reverse(User $user, JournalEntry $entry): bool
    {
        return $user->hasPermissionTo('journal-entries.reverse');
    }
}