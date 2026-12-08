<?php

declare(strict_types=1);

namespace App\Policies;

use App\Models\Student;
use App\Models\User;

class StudentPolicy
{
    /**
     * Admins bypass all checks.
     */
    public function before(User $user, string $ability): ?bool
    {
        return $user->isAdmin ? true : null;
    }

    /**
     * Users allowed to access the student roster.
     */
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole([
            User::ROLE_ADMIN,
            User::ROLE_SALES,
            User::ROLE_TEACHER,
            User::ROLE_FINANCE,
        ]);
    }

    /**
     * View an individual student.
     */
    public function view(User $user, Student $student): bool
    {
        if (
            $user->hasAnyRole([
                User::ROLE_SALES,
                User::ROLE_FINANCE,
            ])
        ) {
            return true;
        }

        if ($user->isTeacher) {
            return $this->teacherHasStudent($user, $student);
        }

        return false;
    }

    /**
     * Users allowed to create students.
     */
    public function create(User $user): bool
    {
        return $user->hasAnyRole([
            User::ROLE_SALES,
        ]);
    }

    /**
     * Class-level permission used by the index page.
     */
    public function updateAny(User $user): bool
    {
        return $user->hasAnyRole([
            User::ROLE_SALES,
        ]);
    }

    /**
     * Update an individual student.
     */
    public function update(User $user, Student $student): bool
    {
        return $user->hasAnyRole([
            User::ROLE_SALES,
        ]);
    }

    /**
     * Delete an individual student.
     */
    public function delete(User $user, Student $student): bool
    {
        return $user->isAdmin;
    }

    /**
     * Class-level delete permission, if needed by the index.
     */
    public function deleteAny(User $user): bool
    {
        return $user->isAdmin;
    }

    /* -----------------------------------------------------------------
     | Helpers
     |-----------------------------------------------------------------*/

    /**
     * A teacher can view a student enrolled in a class or stream
     * assigned to that teacher.
     */
    private function teacherHasStudent(User $user, Student $student): bool
    {
        $teacher = $user->teacher;

        if (!$teacher) {
            return false;
        }

        $assignedClasses = $teacher->classes()
            ->wherePivot('is_active', true)
            ->whereNull('teacher_classes.deleted_at')
            ->select('classes.id');

        $assignedStreams = $teacher->classStreams()
            ->wherePivot('is_active', true)
            ->whereNull('teacher_classes.deleted_at')
            ->select('class_streams.id');

        return $student->classEnrolments()
            ->where(function ($query) use ($assignedClasses, $assignedStreams) {
                $query
                    ->whereIn('class_id', $assignedClasses)
                    ->orWhereIn('class_stream_id', $assignedStreams);
            })
            ->exists();
    }
}
