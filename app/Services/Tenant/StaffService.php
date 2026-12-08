<?php

declare(strict_types=1);

namespace App\Services\Tenant;

use App\Data\Tenant\StaffFilters;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

class StaffService
{
    /**
     * Current tenant's institution level.
     *
     * Falls back to secondary if the tenant hasn't declared one yet.
     */
    private function institutionLevel(): string
    {
        $tenant = function_exists('tenant') ? tenant() : null;

        return $tenant?->institution_type ?? User::INSTITUTION_SECONDARY;
    }

    public function paginate(StaffFilters $filters): LengthAwarePaginator
    {
        return User::query()
            ->with('roles')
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

        $data['password'] = $plainPassword;
        $data['password_changed'] = false;

        $user = DB::transaction(function () use ($data, $role): User {
            /** @var User $user */
            $user = User::query()->create($data);
            $user->assignRole($role);

            return $user->load('roles');
        });

        return [
            'user' => $user,
            'plain_password' => $plainPassword,
        ];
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

            return $user->load('roles');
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

        return $user->load('roles');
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