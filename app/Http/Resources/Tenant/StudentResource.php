<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use App\Models\Student;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Student
 */
class StudentResource extends JsonResource
{
    protected ?string $institutionLevel = null;

    public function withInstitutionLevel(string $institutionLevel): static
    {
        $this->institutionLevel = $institutionLevel;

        return $this;
    }

    protected function isSchoolLevel(): bool
    {
        return in_array($this->institutionLevel, [
            User::INSTITUTION_PRIMARY,
            User::INSTITUTION_SECONDARY,
        ], true);
    }

    protected function isTertiaryLevel(): bool
    {
        return in_array($this->institutionLevel, [
            User::INSTITUTION_COLLEGE,
            User::INSTITUTION_UNIVERSITY,
        ], true);
    }

    /* ---------------------------------------------------------------------
     | Current enrolments
     | --------------------------------------------------------------------- */

    protected function classEnrolment(): ?array
    {
        if (!$this->resource->relationLoaded('classEnrolments')) {
            return null;
        }

        $enrolment = $this->resource->classEnrolments
            ->whereIn('status', ['enrolled', 'repeated'])
            ->sortByDesc('id')
            ->first();

        if (!$enrolment) {
            return null;
        }

        return [
            'id' => $enrolment->id,
            'academic_year_id' => $enrolment->academic_year_id,
            'academic_year_code' => $enrolment->academicYear?->code,
            'class_id' => $enrolment->class_id,
            'class_name' => $enrolment->class?->name,
            'class_stream_id' => $enrolment->class_stream_id,
            'stream_name' => $enrolment->classStream?->stream?->name,
            'enrolment_date' => $enrolment->enrolment_date,
            'status' => $enrolment->status,
            'is_active' => (bool) $enrolment->is_active,
            'display_label' => $enrolment->display_label,
        ];
    }

    protected function programmeEnrolment(): ?array
    {
        if (!$this->resource->relationLoaded('programmeEnrolments')) {
            return null;
        }

        $enrolment = $this->resource->programmeEnrolments
            ->whereIn('status', ['enrolled', 'deferred'])
            ->sortByDesc('id')
            ->first();

        if (!$enrolment) {
            return null;
        }

        return [
            'id' => $enrolment->id,
            'programme_id' => $enrolment->programme_id,
            'programme_code' => $enrolment->programme?->code,
            'programme_name' => $enrolment->programme?->name,
            'course_id' => $enrolment->course_id,
            'course_code' => $enrolment->course?->code,
            'course_name' => $enrolment->course?->name,
            'academic_year_id' => $enrolment->academic_year_id,
            'academic_year_code' => $enrolment->academicYear?->code,
            'enrolment_date' => $enrolment->enrolment_date,
            'status' => $enrolment->status,
            'is_active' => (bool) $enrolment->is_active,
            'display_label' => $enrolment->display_label,
        ];
    }

    /* ---------------------------------------------------------------------
     | Enrolment history
     | --------------------------------------------------------------------- */

    protected function classEnrolmentHistory(): array
    {
        if (!$this->resource->relationLoaded('classEnrolments')) {
            return [];
        }

        return $this->resource->classEnrolments
            ->sortByDesc('id')
            ->map(fn($e) => [
                'id' => $e->id,
                'academic_year_id' => $e->academic_year_id,
                'academic_year_code' => $e->academicYear?->code,
                'class_id' => $e->class_id,
                'class_name' => $e->class?->name,
                'class_stream_id' => $e->class_stream_id,
                'stream_name' => $e->classStream?->stream?->name,
                'status' => $e->status,
                'enrolment_date' => $e->enrolment_date,
                'completion_date' => $e->completion_date,
                'remarks' => $e->remarks,
                'display_label' => $e->display_label,
            ])
            ->values()
            ->all();
    }

    protected function programmeEnrolmentHistory(): array
    {
        if (!$this->resource->relationLoaded('programmeEnrolments')) {
            return [];
        }

        return $this->resource->programmeEnrolments
            ->sortByDesc('id')
            ->map(fn($e) => [
                'id' => $e->id,
                'academic_year_id' => $e->academic_year_id,
                'academic_year_code' => $e->academicYear?->code,
                'programme_id' => $e->programme_id,
                'programme_name' => $e->programme?->name,
                'course_id' => $e->course_id,
                'course_name' => $e->course?->name,
                'status' => $e->status,
                'enrolment_date' => $e->enrolment_date,
                'completion_date' => $e->completion_date,
                'remarks' => $e->remarks,
                'display_label' => $e->display_label,
            ])
            ->values()
            ->all();
    }

    /* ---------------------------------------------------------------------
     | Guardians
     |
     | Guardian model stores profile fields; name/email/phone live on the
     | related User; relationship + permission flags live on the
     | student_guardian pivot. Field names here match what the frontend
     | form expects (is_primary_contact, can_collect).
     | --------------------------------------------------------------------- */

    protected function guardians(): array
    {
        if (!$this->resource->relationLoaded('guardians')) {
            return [];
        }

        return $this->resource->guardians
            ->map(function ($g) {
                /** @var \App\Models\Guardian $g */
                $user = $g->relationLoaded('user') ? $g->user : null;
                $pivot = $g->pivot;

                $firstName = $user?->first_name ?? '';
                $middleName = $user?->middle_name;
                $lastName = $user?->last_name ?? '';

                return [
                    'id' => $g->id,
                    'user_id' => $g->user_id,

                    'first_name' => $firstName,
                    'middle_name' => $middleName,
                    'last_name' => $lastName,
                    'full_name' => trim(implode(' ', array_filter([
                        $firstName,
                        $middleName,
                        $lastName,
                    ]))),

                    'email' => $user?->email,
                    'phone' => $user?->phone,
                    'alternative_phone' => $g->alternative_phone,
                    'occupation' => $g->occupation,
                    'residential_address' => $g->residential_address,

                    // Pivot → frontend field names
                    'relationship' => $pivot?->relationship,
                    'is_primary_contact' => (bool) ($pivot?->is_primary ?? false),
                    'is_emergency_contact' => (bool) ($pivot?->is_emergency_contact ?? false),
                    'can_collect' => (bool) ($pivot?->can_pickup_student ?? false),
                ];
            })
            ->values()
            ->all();
    }

    /* ---------------------------------------------------------------------
     | Geo
     | --------------------------------------------------------------------- */

    protected function geoLocation(): ?array
    {
        $user = $this->resource->relationLoaded('user')
            ? $this->resource->user
            : null;

        if (!$user) {
            return null;
        }

        return [
            'county_id' => $user->county_id,
            'county_name' => $user->county?->name,
            'constituency_id' => $user->constituency_id,
            'constituency_name' => $user->constituency?->name,
            'ward_id' => $user->ward_id,
            'ward_name' => $user->ward?->name,
            'location_id' => $user->location_id,
            'location_name' => $user->location?->name,
        ];
    }

    /* ---------------------------------------------------------------------
     | Transform
     | --------------------------------------------------------------------- */

    public function toArray(Request $request): array
    {
        $user = $this->resource->relationLoaded('user')
            ? $this->resource->user
            : null;

        $fullName = $user
            ? trim(implode(' ', array_filter([
                $user->first_name,
                $user->middle_name,
                $user->last_name,
            ])))
            : null;

        $initials = $user
            ? mb_strtoupper(
                mb_substr((string) $user->first_name, 0, 1)
                . mb_substr((string) $user->last_name, 0, 1)
            )
            : null;

        return [
            // Identity
            'user_id' => $this->user_id,
            'name' => $fullName,
            'first_name' => $user?->first_name,
            'middle_name' => $user?->middle_name,
            'last_name' => $user?->last_name,
            'initials' => $initials,
            'email' => $user?->email,
            'phone' => $user?->phone,
            'gender' => $user?->gender,
            'gender_label' => $user?->gender_label,
            'avatar_url' => $user?->avatar_url,
            'status' => $user?->status,
            'status_label' => $user?->status_label,
            'can_login' => $user?->can_login,
            'password_changed' => (bool) ($user?->password_changed ?? false),

            // Student profile
            'id' => $this->id,
            'admission_number' => $this->admission_number,
            'admission_date' => $this->admission_date,
            'date_of_birth' => $this->date_of_birth,
            'age' => $this->age,
            'nationality' => $this->nationality,
            'citizenship' => $this->citizenship,
            'residential_address' => $this->residential_address,
            'student_status' => $this->student_status,
            'student_status_label' => $this->student_status_label,
            'is_active' => (bool) $this->is_active,

            // Geo (flat)
            'county_id' => $user?->county_id,
            'county_name' => $user?->county?->name,
            'constituency_id' => $user?->constituency_id,
            'constituency_name' => $user?->constituency?->name,
            'ward_id' => $user?->ward_id,
            'ward_name' => $user?->ward?->name,
            'location_id' => $user?->location_id,
            'location_name' => $user?->location?->name,

            'geo' => $this->when(
                $user && ($user->county_id || $user->constituency_id || $user->ward_id || $user->location_id),
                fn() => $this->geoLocation()
            ),

            // Institution flags
            'is_school_level' => $this->isSchoolLevel(),
            'is_tertiary_level' => $this->isTertiaryLevel(),

            // Complete user
            'user' => $this->whenLoaded('user', function () use ($user) {
                if (!$user) {
                    return null;
                }

                return [
                    'id' => $user->id,
                    'first_name' => $user->first_name,
                    'middle_name' => $user->middle_name,
                    'last_name' => $user->last_name,
                    'name' => trim(implode(' ', array_filter([
                        $user->first_name,
                        $user->middle_name,
                        $user->last_name,
                    ]))),
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'gender' => $user->gender,
                    'avatar_url' => $user->avatar_url,
                    'status' => $user->status,
                    'county_id' => $user->county_id,
                    'county_name' => $user->county?->name,
                    'constituency_id' => $user->constituency_id,
                    'constituency_name' => $user->constituency?->name,
                    'ward_id' => $user->ward_id,
                    'ward_name' => $user->ward?->name,
                    'location_id' => $user->location_id,
                    'location_name' => $user->location?->name,
                ];
            }),

            'identifiers' => $this->whenLoaded('identifiers'),

            // Current enrolment
            'class_enrolment' => $this->when(
                $this->isSchoolLevel() && $this->resource->relationLoaded('classEnrolments'),
                fn() => $this->classEnrolment()
            ),
            'programme_enrolment' => $this->when(
                $this->isTertiaryLevel() && $this->resource->relationLoaded('programmeEnrolments'),
                fn() => $this->programmeEnrolment()
            ),

            // Enrolment history
            'class_enrolment_history' => $this->isSchoolLevel()
                ? $this->classEnrolmentHistory()
                : [],
            'programme_enrolment_history' => $this->isTertiaryLevel()
                ? $this->programmeEnrolmentHistory()
                : [],

            // Guardians
            'guardians' => $this->guardians(),

            // Timestamps
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'deleted_at' => $this->deleted_at,
        ];
    }
}