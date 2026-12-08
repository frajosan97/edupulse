<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\CourseFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreCourseRequest;
use App\Http\Requests\Tenant\UpdateCourseRequest;
use App\Http\Resources\Tenant\CourseResource;
use App\Models\Course;
use App\Models\Programme;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class CourseController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = CourseFilters::fromRequest($request, Course::SORTS);

        $query = Course::query()
            ->with('programme')
            ->withCount(['units', 'enrolments'])
            ->filtered($filters->toArray())
            ->when($filters->trashed === 'only', fn($q) => $q->onlyTrashed())
            ->when($filters->trashed === 'with', fn($q) => $q->withTrashed());

        $courses = $query
            ->paginate($filters->perPage)
            ->withQueryString();

        $programmes = Programme::query()
            ->active()
            ->ordered()
            ->get(['id', 'name', 'code']);

        return Inertia::render('college_university/course', [
            'courses' => $courses->through(
                fn($course) => (new CourseResource($course))->resolve()
            ),

            'programmes' => $programmes->map(fn($p) => [
                'id' => $p->id,
                'name' => $p->name,
                'code' => $p->code,
            ]),

            'filters' => $filters->toArray(),

            'can' => [
                'create' => $request->user()->can('create', Course::class),
                'update' => $request->user()->can('update', new Course()),
                'delete' => $request->user()->can('delete', new Course()),
                'restore' => $request->user()->can('restoreAny', Course::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', Course::class),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(StoreCourseRequest $request): RedirectResponse
    {
        $data = $request->validated();

        try {
            Course::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Course created successfully.'),
            ]);

            return redirect()->route('courses.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create course.'),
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
        UpdateCourseRequest $request,
        Course $course,
    ): RedirectResponse {
        $this->authorize('update', $course);

        $data = $request->validated();

        try {
            $course->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Course updated successfully.'),
            ]);

            return redirect()->route('courses.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update course.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(Course $course): RedirectResponse
    {
        $this->authorize('delete', $course);

        if (!$course->canBeDeleted()) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Cannot delete a course that still has units.'),
            ]);

            return back();
        }

        try {
            $course->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Course deleted successfully.'),
            ]);

            return redirect()->route('courses.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete course.'),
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
        $course = Course::withTrashed()->findOrFail($id);

        $this->authorize('restore', $course);

        try {
            $course->restore();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Course restored successfully.'),
            ]);

            return redirect()->route('courses.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore course.'),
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
        $course = Course::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $course);

        try {
            DB::transaction(fn() => $course->forceDelete());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Course permanently deleted.'),
            ]);

            return redirect()->route('courses.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete course.'),
            ]);

            return back();
        }
    }
}