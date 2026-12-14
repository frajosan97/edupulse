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

    /**
     * Set the institution type before resolving the resource.
     */
    public function withInstitutionLevel(string $institutionLevel): static
    {
        $this->institutionLevel = $institutionLevel;

        return $this;
    }

    /**
     * Determine whether this is a school-level institution.
     */
    protected function isSchoolLevel(): bool
    {
        return in_array($this->institutionLevel, [
            User::INSTITUTION_PRIMARY,
            User::INSTITUTION_SECONDARY,
        ], true);
    }

    /**
     * Determine whether this is a tertiary institution.
     */
    protected function isTertiaryLevel(): bool
    {
        return in_array($this->institutionLevel, [
            User::INSTITUTION_COLLEGE,
            User::INSTITUTION_UNIVERSITY,
        ], true);
    }

    /**
     * Get the active class enrolment.
     */
    protected function classEnrolment(): ?array
    {
        if (!$this->resource->relationLoaded('classEnrolments')) {
            return null;
        }

        $enrolment = $this->resource->classEnrolments
            ->firstWhere('is_active', true);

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
            'stream_name' => $enrolment->classStream?->name,
            'enrolment_date' => $enrolment->enrolment_date,
            'status' => $enrolment->status,
            'is_active' => (bool) $enrolment->is_active,
            'display_label' => $enrolment->display_label,
        ];
    }

    /**
     * Get the active programme enrolment.
     */
    protected function programmeEnrolment(): ?array
    {
        if (!$this->resource->relationLoaded('programmeEnrolments')) {
            return null;
        }

        $enrolment = $this->resource->programmeEnrolments
            ->firstWhere('is_active', true);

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

    /**
     * Get the geo location data from the related user.
     */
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

    /**
     * Transform the resource into an array.
     */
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
            /*
            |--------------------------------------------------------------------------
            | Identity - users table
            |--------------------------------------------------------------------------
            */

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

            /*
            |--------------------------------------------------------------------------
            | Student profile - students table
            |--------------------------------------------------------------------------
            */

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

            /*
            |--------------------------------------------------------------------------
            | Geo location - users table
            |--------------------------------------------------------------------------
            */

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

            /*
            |--------------------------------------------------------------------------
            | Complete user relationship
            |--------------------------------------------------------------------------
            */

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

                    // Geo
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

            /*
            |--------------------------------------------------------------------------
            | Identifiers
            |--------------------------------------------------------------------------
            */

            'identifiers' => $this->whenLoaded('identifiers'),

            /*
            |--------------------------------------------------------------------------
            | Institution-specific enrolment
            |--------------------------------------------------------------------------
            */

            'class_enrolment' => $this->when(
                $this->isSchoolLevel()
                && $this->resource->relationLoaded('classEnrolments'),
                fn() => $this->classEnrolment()
            ),

            'programme_enrolment' => $this->when(
                $this->isTertiaryLevel()
                && $this->resource->relationLoaded('programmeEnrolments'),
                fn() => $this->programmeEnrolment()
            ),

            /*
            |--------------------------------------------------------------------------
            | Timestamps
            |--------------------------------------------------------------------------
            */

            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'deleted_at' => $this->deleted_at,
        ];
    }
}