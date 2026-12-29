<?php

declare(strict_types=1);

namespace App\Services\Tenant;

use App\Data\Tenant\StaffFilters;
use App\Enums\InstitutionType;
use App\Models\Constituency;
use App\Models\County;
use App\Models\Location;
use App\Models\User;
use App\Models\Ward;
use App\Support\ReportContext;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;
use Spatie\LaravelPdf\Facades\Pdf;
use Spatie\LaravelPdf\PdfBuilder;

class StaffService
{
    public const MAX_EXPORT_ROWS = 5000;

    private const PDF_LIST_VIEW = 'reports.tenant.staff-list';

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

    /*
    |--------------------------------------------------------------------------
    | Queries
    |--------------------------------------------------------------------------
    */

    /**
     * Base query shared by pagination, PDF export, and Excel export.
     */
    public function query(StaffFilters $filters): Builder
    {
        /** @var Builder $query */
        $query = User::query()
            ->with([
                'roles',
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
            ->orderBy($filters->sort, $filters->dir);

        return $query;
    }

    public function paginate(StaffFilters $filters): LengthAwarePaginator
    {
        return $this->query($filters)
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    public function allForPdf(StaffFilters $filters): Collection
    {
        return $this->query($filters)
            ->limit(self::MAX_EXPORT_ROWS)
            ->get();
    }

    public function exportQuery(StaffFilters $filters): Builder
    {
        return $this->query($filters)->limit(self::MAX_EXPORT_ROWS);
    }

    public function exportCollection(StaffFilters $filters): Collection
    {
        return $this->exportQuery($filters)->get();
    }

    /*
    |--------------------------------------------------------------------------
    | Mutations
    |--------------------------------------------------------------------------
    */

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

    /*
    |--------------------------------------------------------------------------
    | Lookups
    |--------------------------------------------------------------------------
    */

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

    public function findForPrint(User $staff): User
    {
        return $staff->load([
            'roles',
            'county:id,name',
            'constituency:id,name',
            'ward:id,name',
            'location:id,name',
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | PDF Rendering (Spatie laravel-pdf + Cloudflare driver)
    |--------------------------------------------------------------------------
    */

    /**
     * Render the staff list PDF and download.
     */
    public function renderListPdf(StaffFilters $filters): PdfBuilder
    {
        $filename = 'staff-list-' . now()->format('Y-m-d-His') . '.pdf';

        return Pdf::view(
            self::PDF_LIST_VIEW,
            ReportContext::make([
                'users' => $this->exportCollection($filters),
                'filterSummary' => $this->filterSummary($filters),
                'institutionLevel' => $this->institutionLevel(),
            ]),
        )
            ->driver('cloudflare')
            ->format('a4')
            ->download($filename);
    }

    /*
    |--------------------------------------------------------------------------
    | Internals
    |--------------------------------------------------------------------------
    */

    private function filterSummary(StaffFilters $filters): string
    {
        $bits = [];

        if ($filters->search !== '') {
            $bits[] = 'Search: "' . $filters->search . '"';
        }
        if ($filters->status !== '') {
            $bits[] = 'Status: ' . Str::headline($filters->status);
        }
        if ($filters->role !== '') {
            $bits[] = 'Role: ' . User::roleLabel($filters->role);
        }
        if ($filters->countyId !== null) {
            if ($county = County::find($filters->countyId)) {
                $bits[] = 'County: ' . $county->name;
            }
        }
        if ($filters->constituencyId !== null) {
            if ($constituency = Constituency::find($filters->constituencyId)) {
                $bits[] = 'Constituency: ' . $constituency->name;
            }
        }
        if ($filters->wardId !== null) {
            if ($ward = Ward::find($filters->wardId)) {
                $bits[] = 'Ward: ' . $ward->name;
            }
        }
        if ($filters->locationId !== null) {
            if ($location = Location::find($filters->locationId)) {
                $bits[] = 'Location: ' . $location->name;
            }
        }
        if ($filters->trashed !== '') {
            $bits[] = 'Trashed: ' . $filters->trashed;
        }

        return implode(' • ', $bits);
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