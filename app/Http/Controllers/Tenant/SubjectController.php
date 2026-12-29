<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\SubjectFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreSubjectRequest;
use App\Http\Requests\Tenant\UpdateSubjectRequest;
use App\Http\Resources\Tenant\SubjectResource;
use App\Models\Subject;
use App\Services\Tenant\SubjectService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\LaravelPdf\PdfBuilder;
use Throwable;

class SubjectController extends Controller
{
    public function __construct(
        private readonly SubjectService $subjects,
    ) {
    }

    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Subject::class);

        $filters = SubjectFilters::fromRequest($request, Subject::SORTS);

        $subjects = $this->subjects->paginate($filters);

        return Inertia::render('primary_secondary/subjects', [
            'subjects' => $subjects->through(
                fn($s) => (new SubjectResource($s))->resolve()
            ),
            'departments' => $this->subjects->departments(),
            'curricula' => $this->subjects->curricula(),
            'pathways' => $this->subjects->pathways(),
            'gradingSystems' => $this->subjects->gradingSystems(),
            'filters' => $filters->toArray(),
            'can' => [
                'create' => $request->user()->can('create', Subject::class),
                'update' => $request->user()->can('update', new Subject()),
                'delete' => $request->user()->can('delete', new Subject()),
                'restore' => $request->user()->can('restoreAny', Subject::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', Subject::class),
                'export' => $request->user()->can('viewAny', Subject::class),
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
        $this->authorize('viewAny', Subject::class);

        $filters = SubjectFilters::fromRequest($request, Subject::SORTS);

        return $this->subjects->renderListPdf($filters);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(StoreSubjectRequest $request): RedirectResponse
    {
        $data = $request->validated();

        try {
            Subject::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Subject created successfully.'),
            ]);

            return redirect()->route('subjects.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create subject: ' . $exception->getMessage()),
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
        UpdateSubjectRequest $request,
        Subject $subject,
    ): RedirectResponse {
        $this->authorize('update', $subject);

        $data = $request->validated();

        try {
            $subject->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Subject updated successfully.'),
            ]);

            return redirect()->route('subjects.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update subject.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(Subject $subject): RedirectResponse
    {
        $this->authorize('delete', $subject);

        try {
            $subject->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Subject deleted successfully.'),
            ]);

            return redirect()->route('subjects.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete subject.'),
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
        $subject = Subject::withTrashed()->findOrFail($id);

        $this->authorize('restore', $subject);

        try {
            $subject->restore();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Subject restored successfully.'),
            ]);

            return redirect()->route('subjects.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore subject.'),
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
        $subject = Subject::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $subject);

        try {
            DB::transaction(fn() => $subject->forceDelete());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Subject permanently deleted.'),
            ]);

            return redirect()->route('subjects.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete subject.'),
            ]);

            return back();
        }
    }
}