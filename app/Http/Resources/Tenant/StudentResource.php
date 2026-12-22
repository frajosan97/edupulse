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

    /* ────────────────────────────────────────────────────────────────────
     | Current enrolments
     | ──────────────────────────────────────────────────────────────────── */

    protected function currentClassEnrolment(): ?array
    {
        if (!$this->resource->relationLoaded('classEnrolments')) {
            return null;
        }

        $enrolment = $this->resource->classEnrolments
            ->whereIn('status', ['enrolled', 'repeated'])
            ->sortByDesc('id')
            ->first();

        return $enrolment
            ? (new StudentClassEnrolmentResource($enrolment))->resolve()
            : null;
    }

    protected function currentProgrammeEnrolment(): ?array
    {
        if (!$this->resource->relationLoaded('programmeEnrolments')) {
            return null;
        }

        $enrolment = $this->resource->programmeEnrolments
            ->whereIn('status', ['enrolled', 'deferred'])
            ->sortByDesc('id')
            ->first();

        return $enrolment
            ? (new StudentProgrammeEnrolmentResource($enrolment))->resolve()
            : null;
    }

    /* ────────────────────────────────────────────────────────────────────
     | Enrolment history
     | ──────────────────────────────────────────────────────────────────── */

    protected function classEnrolmentHistory(): array
    {
        if (!$this->resource->relationLoaded('classEnrolments')) {
            return [];
        }

        return $this->resource->classEnrolments
            ->sortByDesc('id')
            ->map(fn($e) => (new StudentClassEnrolmentHistoryResource($e))->resolve())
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
            ->map(fn($e) => (new StudentProgrammeEnrolmentHistoryResource($e))->resolve())
            ->values()
            ->all();
    }

    /* ────────────────────────────────────────────────────────────────────
     | Guardians
     | ──────────────────────────────────────────────────────────────────── */

    protected function guardians(): array
    {
        if (!$this->resource->relationLoaded('guardians')) {
            return [];
        }

        return $this->resource->guardians
            ->map(fn($g) => (new StudentGuardianResource($g))->resolve())
            ->values()
            ->all();
    }

    /* ────────────────────────────────────────────────────────────────────
     | Geo
     | ──────────────────────────────────────────────────────────────────── */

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

    /* ────────────────────────────────────────────────────────────────────
     | Transform
     | ──────────────────────────────────────────────────────────────────── */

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

        $hasGeo = $user && (
            $user->county_id
            || $user->constituency_id
            || $user->ward_id
            || $user->location_id
        );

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

            'geo' => $this->when($hasGeo, fn() => $this->geoLocation()),

            // Institution flags
            'is_school_level' => $this->isSchoolLevel(),
            'is_tertiary_level' => $this->isTertiaryLevel(),

            // Complete user
            'user' => $this->whenLoaded(
                'user',
                fn() => $user
                    ? (new StudentUserResource($user))->resolve()
                    : null
            ),

            'identifiers' => $this->whenLoaded('identifiers'),

            // Current enrolment (includes synced subjects / units)
            'class_enrolment' => $this->when(
                $this->isSchoolLevel()
                && $this->resource->relationLoaded('classEnrolments'),
                fn() => $this->currentClassEnrolment()
            ),
            'programme_enrolment' => $this->when(
                $this->isTertiaryLevel()
                && $this->resource->relationLoaded('programmeEnrolments'),
                fn() => $this->currentProgrammeEnrolment()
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