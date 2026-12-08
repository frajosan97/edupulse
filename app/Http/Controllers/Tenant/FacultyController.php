<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\FacultyFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreFacultyRequest;
use App\Http\Requests\Tenant\UpdateFacultyRequest;
use App\Http\Resources\Tenant\FacultyResource;
use App\Models\Faculty;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class FacultyController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = FacultyFilters::fromRequest(
            $request,
            Faculty::SORTS
        );

        $query = Faculty::query()
            ->withCount(['schools', 'departments'])
            ->filtered($filters->toArray())
            ->when(
                $filters->trashed === 'only',
                fn($query) => $query->onlyTrashed()
            )
            ->when(
                $filters->trashed === 'with',
                fn($query) => $query->withTrashed()
            );

        $faculties = $query
            ->paginate($filters->perPage)
            ->withQueryString();

        return Inertia::render('college_university/faculty', [
            'faculties' => $faculties->through(
                fn($faculty) =>
                    (new FacultyResource($faculty))->resolve()
            ),
            'filters' => $filters->toArray(),
            'can' => [
                'create' => $request->user()->can('create', Faculty::class),
                'update' => $request->user()->can('update', new Faculty()),
                'delete' => $request->user()->can('delete', new Faculty()),
                'restore' => $request->user()->can('restoreAny', Faculty::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', Faculty::class),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(
        StoreFacultyRequest $request
    ): RedirectResponse {
        $data = $request->validated();

        try {
            Faculty::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Faculty created successfully.'),
            ]);

            return redirect()->route('faculties.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create faculty.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Update
    |--------------------------------------------------------------------------
    */

    public function update(
        UpdateFacultyRequest $request,
        Faculty $faculty,
    ): RedirectResponse {
        $this->authorize('update', $faculty);

        $data = $request->validated();

        try {
            $faculty->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Faculty updated successfully.'),
            ]);

            return redirect()->route('faculties.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update faculty.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(
        Faculty $faculty
    ): RedirectResponse {
        $this->authorize('delete', $faculty);

        if (!$faculty->canBeDeleted()) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Cannot delete a faculty that still has schools or departments.'),
            ]);

            return back();
        }

        try {
            $faculty->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Faculty deleted successfully.'),
            ]);

            return redirect()->route('faculties.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete faculty.'),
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
        $faculty = Faculty::withTrashed()->findOrFail($id);

        $this->authorize('restore', $faculty);

        try {
            $faculty->restore();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Faculty restored successfully.'),
            ]);

            return redirect()->route('faculties.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore faculty.'),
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
        $faculty = Faculty::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $faculty);

        try {
            DB::transaction(
                fn() => $faculty->forceDelete()
            );

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Faculty permanently deleted.'),
            ]);

            return redirect()->route('faculties.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete faculty.'),
            ]);

            return back();
        }
    }
}