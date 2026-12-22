<?php

declare(strict_types=1);

namespace App\Services\Tenant;

use App\Data\Tenant\StaffFilters;
use App\Enums\InstitutionType;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

class StaffService
{
    private function institutionLevel(): string
    {
        $tenant = function_exists('tenant') ? tenant() : null;

        $raw = $tenant?->institution_type ?? null;
        $level = $this->normalizeInstitutionType($raw);

        return $level ?? User::INSTITUTION_SECONDARY;
    }

    /**
     * Accepts an InstitutionType enum, a raw string, or null and
     * returns the canonical string form (or null when unresolvable).
     */
    private function normalizeInstitutionType(mixed $value): ?string
    {
        if ($value instanceof InstitutionType) {
            return $value->value;
        }

        return is_string($value) && $value !== '' ? $value : null;
    }

    public function paginate(StaffFilters $filters): LengthAwarePaginator
    {
        return User::query()
            ->with([
                'roles',
                // ── GEO: eager-load geography labels for the staff table
                'county:id,name',
                'constituency:id,name',
                'ward:id,name',
                'location:id,name',
            ])
            ->whereHas('roles', fn($q) => $q->whereIn('name', User::STAFF_ROLES))
            ->when(
                $filters->search !== '',
                fn($q) => $q->search($filters->search)
            )
            ->when(
                $filters->status !== '',
                fn($q) => $q->where('status', $filters->status)
            )
            ->when(
                $filters->role !== '',
                fn($q) => $q->withRole($filters->role)
            )
            // ── GEO: geography filters (already on `users`)
            ->when(
                $filters->countyId !== null,
                fn($q) => $q->where('county_id', $filters->countyId)
            )
            ->when(
                $filters->constituencyId !== null,
                fn($q) => $q->where('constituency_id', $filters->constituencyId)
            )
            ->when(
                $filters->wardId !== null,
                fn($q) => $q->where('ward_id', $filters->wardId)
            )
            ->when(
                $filters->locationId !== null,
                fn($q) => $q->where('location_id', $filters->locationId)
            )
            ->when(
                $filters->trashed === 'only',
                fn($q) => $q->onlyTrashed()
            )
            ->when(
                $filters->trashed === 'with',
                fn($q) => $q->withTrashed()
            )
            ->orderBy($filters->sort, $filters->dir)
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array{user: User, plain_password: string}
     */
    public function create(array $data): array
    {
        $role = $data['role'] ?? null;

        if (!is_string($role) || $role === '') {
            throw new InvalidArgumentException('A role is required to create a staff member.');
        }

        $this->assertStaffRoleForInstitution($role);

        unset($data['role']);

        $plainPassword = Str::password(12);

        $data['username'] = $this->generateUsername($data);
        $data['password'] = $plainPassword;
        $data['password_changed'] = false;

        $user = DB::transaction(function () use ($data, $role): User {
            /** @var User $user */
            $user = User::query()->create($data);
            $user->assignRole($role);

            return $user->load([
                'roles',
                // ── GEO: include geography so the caller can display it
                'county:id,name',
                'constituency:id,name',
                'ward:id,name',
                'location:id,name',
            ]);
        });

        return [
            'user' => $user,
            'plain_password' => $plainPassword,
        ];
    }

    /**
     * Generate a unique username for a staff member, based on their name.
     *
     * @param  array<string, mixed>  $data
     */
    private function generateUsername(array $data): string
    {
        $base = Str::slug(
            trim(($data['first_name'] ?? '') . ' ' . ($data['last_name'] ?? '')),
            '.',
        ) ?: 'staff';

        $candidate = $base;
        $i = 1;

        while (User::query()->where('username', $candidate)->exists()) {
            $candidate = "{$base}{$i}";
            $i++;
        }

        return $candidate;
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(User $user, array $data): User
    {
        $role = $data['role'] ?? null;
        unset($data['role']);

        if ($role !== null) {
            $this->assertStaffRoleForInstitution($role);
        }

        return DB::transaction(function () use ($user, $data, $role): User {
            $user->update($data);

            if ($role !== null) {
                $preserved = $user->getRoleNames()
                    ->reject(fn(string $name): bool => in_array($name, User::STAFF_ROLES, true))
                    ->push($role)
                    ->unique()
                    ->values()
                    ->all();

                $user->syncRoles($preserved);
            }

            return $user->load([
                'roles',
                // ── GEO: include geography so the caller can display it
                'county:id,name',
                'constituency:id,name',
                'ward:id,name',
                'location:id,name',
            ]);
        });
    }

    public function delete(User $user, ?User $actor = null): void
    {
        if ($actor !== null && $actor->is($user)) {
            throw new \DomainException('A user cannot delete their own account.');
        }

        $user->delete();
    }

    public function restore(User $user): User
    {
        $user->restore();

        return $user->load([
            'roles',
            'county:id,name',
            'constituency:id,name',
            'ward:id,name',
            'location:id,name',
        ]);
    }

    public function forceDelete(User $user): void
    {
        DB::transaction(fn() => $user->forceDelete());
    }

    /**
     * @return array<string, mixed>
     */
    public function options(): array
    {
        $allowedRoles = array_values(array_intersect(
            User::STAFF_ROLES,
            User::rolesForInstitutionLevel($this->institutionLevel()),
        ));

        return [
            'roles' => collect($allowedRoles)->map(fn(string $r): array => [
                'value' => $r,
                'label' => User::roleLabel($r),
            ])->values()->all(),
            'statuses' => collect([
                User::STATUS_PENDING,
                User::STATUS_ACTIVE,
                User::STATUS_INACTIVE,
                User::STATUS_SUSPENDED,
            ])->map(fn(string $s): array => [
                    'value' => $s,
                    'label' => Str::headline($s),
                ])->values()->all(),
        ];
    }

    private function assertStaffRoleForInstitution(string $role): void
    {
        if (!in_array($role, User::STAFF_ROLES, true)) {
            throw new InvalidArgumentException("`{$role}` is not a staff role.");
        }

        $level = $this->institutionLevel();

        if (!User::roleIsValidForInstitutionLevel($role, $level)) {
            throw new InvalidArgumentException(
                "The `{$role}` role is not available for "
                . User::institutionLevelLabel($level) . ' institutions.'
            );
        }
    }
}