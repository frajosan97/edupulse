<?php

declare(strict_types=1);

namespace App\Http\Resources\Tenant;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class StaffResource extends JsonResource
{
    /**
     * Institution level for the current tenant. Resolved once per response.
     */
    private static ?string $institutionLevel = null;

    /**
     * Override the institution level (e.g. when resolving from a controller
     * that already knows the tenant). Returns $this for fluent chaining.
     */
    public function withInstitutionLevel(string $level): static
    {
        self::$institutionLevel = $level;

        return $this;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $roleNames = $this->relationLoaded('roles')
            ? $this->roles->pluck('name')->values()->all()
            : [];

        $primaryRole = $this->primaryRole();
        $level = $this->resolveInstitutionLevel();

        // Roles a user may actually hold, scoped to the tenant's level.
        $allowedStaffRoles = array_values(array_intersect(
            User::STAFF_ROLES,
            User::rolesForInstitutionLevel($level),
        ));

        return [
            'id' => $this->id,
            'username' => $this->username,
            'name' => $this->full_name,
            'first_name' => $this->first_name,
            'middle_name' => $this->middle_name,
            'last_name' => $this->last_name,
            'full_name' => $this->full_name,
            'initials' => $this->initials,
            'email' => $this->email,
            'phone' => $this->phone,
            'email_verified_at' => $this->email_verified_at?->toIso8601String(),
            'gender' => $this->gender,
            'gender_label' => $this->gender_label,
            'avatar_url' => $this->avatar_url,
            'signature_url' => $this->signature_url,
            'status' => $this->status,
            'status_label' => $this->status_label,
            'can_login' => $this->can_login,
            'password_changed' => $this->password_changed,

            // Assigned roles (what this user actually has).
            'roles' => $this->whenLoaded('roles', fn() => $this->roles
                ->map(fn($r): array => [
                    'name' => $r->name,
                    'label' => User::roleLabel($r->name),
                ])
                ->values()),

            // Role picker options, scoped to this tenant's institution level.
            'roles_options' => collect($allowedStaffRoles)
                ->map(fn(string $r): array => [
                    'value' => $r,
                    'label' => User::roleLabel($r),
                ])
                ->values(),

            'role_slugs' => $this->whenLoaded('roles', fn() => $roleNames),
            'primary_role' => $primaryRole,
            'primary_role_slug' => $primaryRole,
            'primary_role_label' => $this->primaryRoleLabel(),

            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }

    /**
     * Resolve the institution level once, from the request's tenant context.
     * Falls back to the model's own tenant if available, then to a safe default.
     */
    private function resolveInstitutionLevel(): string
    {
        if (self::$institutionLevel !== null) {
            return self::$institutionLevel;
        }

        // Adapt to your tenancy package (stancl/tenancy, spatie/multitenancy, etc.)
        $tenant = function_exists('tenant') ? tenant() : null;

        self::$institutionLevel = $tenant?->institution_type
            ?? User::INSTITUTION_SECONDARY; // safe fallback; adjust as needed

        return self::$institutionLevel;
    }
}