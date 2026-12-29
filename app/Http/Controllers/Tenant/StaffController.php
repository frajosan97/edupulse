<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\StaffFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreStaffRequest;
use App\Http\Requests\Tenant\UpdateStaffRequest;
use App\Http\Resources\Tenant\StaffResource;
use App\Models\User;
use App\Services\Tenant\StaffService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\LaravelPdf\PdfBuilder;
use Throwable;

class StaffController extends Controller
{
    private readonly string $institutionLevel;

    public function __construct(
        private readonly StaffService $staff,
        Request $request,
    ) {
        $tenant = function_exists('tenant') ? tenant() : null;

        $this->institutionLevel = $tenant?->institution_type
            ?? User::INSTITUTION_SECONDARY;
    }

    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', User::class);

        $filters = StaffFilters::fromRequest($request);
        $users = $this->staff->paginate($filters);

        return Inertia::render('common/staff/index', [
            'users' => $users->through(
                fn($user) => (new StaffResource($user))
                    ->withInstitutionLevel($this->institutionLevel)
                    ->resolve()
            ),
            'filters' => $filters->toArray(),
            'options' => $this->staff->options(),
            'can' => [
                'create' => $request->user()->can('create', User::class),
                'update' => $request->user()->can('updateAny', User::class),
                'delete' => $request->user()->can('deleteAny', User::class),
                'restore' => $request->user()->can('restoreAny', User::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', User::class),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Export PDF
    |--------------------------------------------------------------------------
    */

    public function exportPdf(Request $request): PdfBuilder
    {
        $this->authorize('viewAny', User::class);

        $filters = StaffFilters::fromRequest($request);

        return $this->staff->renderListPdf($filters);
    }

    /*
    |--------------------------------------------------------------------------
    | Create
    |--------------------------------------------------------------------------
    */

    public function create(): Response
    {
        $this->authorize('create', User::class);

        return Inertia::render('common/staff/create', [
            'roles_options' => $this->staff->options()['roles'],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(StoreStaffRequest $request): RedirectResponse
    {
        try {
            $result = $this->staff->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Staff member created successfully.'),
            ]);

            return redirect()->route('staff.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create staff member.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Show
    |--------------------------------------------------------------------------
    */

    public function show(User $staff): Response
    {
        abort_unless($staff->exists, 404);
        $this->authorize('view', $staff);

        return Inertia::render('common/staff/show', [
            'staff' => (new StaffResource($staff->load('roles')))
                ->withInstitutionLevel($this->institutionLevel)
                ->resolve(),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Edit
    |--------------------------------------------------------------------------
    */

    public function edit(User $staff): Response
    {
        abort_unless($staff->exists, 404);

        $this->authorize('update', $staff);

        return Inertia::render('common/staff/edit', [
            'staff' => (new StaffResource($staff->load('roles')))
                ->withInstitutionLevel($this->institutionLevel)
                ->resolve(),
            'roles_options' => $this->staff->options()['roles'],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Update
    |--------------------------------------------------------------------------
    */

    public function update(
        UpdateStaffRequest $request,
        User $staff,
    ): RedirectResponse {
        $this->authorize('update', $staff);

        try {
            $this->staff->update($staff, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Staff member updated successfully.'),
            ]);

            return redirect()->route('staff.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update staff member.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(Request $request, User $staff): RedirectResponse
    {
        $this->authorize('delete', $staff);

        try {
            $this->staff->delete($staff, $request->user());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Staff member deleted successfully.'),
            ]);

            return redirect()->route('staff.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete staff member.'),
            ]);

            return back();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Restore
    |--------------------------------------------------------------------------
    */

    public function restore(int $id): RedirectResponse
    {
        $staff = User::withTrashed()->findOrFail($id);

        $this->authorize('restore', $staff);

        try {
            $this->staff->restore($staff);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Staff member restored successfully.'),
            ]);

            return redirect()->route('staff.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore staff member.'),
            ]);

            return back();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Force Delete
    |--------------------------------------------------------------------------
    */

    public function forceDestroy(int $id): RedirectResponse
    {
        $staff = User::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $staff);

        try {
            $this->staff->forceDelete($staff);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Staff member permanently deleted.'),
            ]);

            return redirect()->route('staff.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete staff member.'),
            ]);

            return back();
        }
    }
}