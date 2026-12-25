<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\SubjectFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreSubjectRequest;
use App\Http\Requests\Tenant\UpdateSubjectRequest;
use App\Http\Resources\Tenant\SubjectResource;
use App\Models\Curriculum;
use App\Models\Department;
use App\Models\GradingSystem;
use App\Models\Pathway;
use App\Models\Subject;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class SubjectController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = SubjectFilters::fromRequest($request, Subject::SORTS);

        $query = Subject::query()
            ->with([
                'department:id,name,code',
                'curriculum:id,name,code',
                'pathway:id,name,code',
                'gradingSystem:id,name,code,type',
            ])
            ->filtered($filters->toArray())
            ->when($filters->trashed === 'only', fn($q) => $q->onlyTrashed())
            ->when($filters->trashed === 'with', fn($q) => $q->withTrashed());

        $subjects = $query->paginate($filters->perPage)->withQueryString();

        $departments = Department::query()
            ->active()
            ->ordered()
            ->get(['id', 'name', 'code'])
            ->map(fn($d): array => [
                'value' => $d->id,
                'label' => $d->code ? "{$d->name} ({$d->code})" : $d->name,
            ])
            ->values();

        $curricula = Curriculum::query()->orderBy('name')->get(['id', 'name', 'code']);
        $pathways = Pathway::query()->orderBy('name')->get(['id', 'name', 'code']);
        $gradingSystems = GradingSystem::query()
            ->active()
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'type']);

        return Inertia::render('primary_secondary/subjects', [
            'subjects' => $subjects->through(
                fn($s) => (new SubjectResource($s))->resolve()
            ),
            'departments' => $departments,
            'curricula' => $curricula,
            'pathways' => $pathways,
            'gradingSystems' => $gradingSystems,
            'filters' => $filters->toArray(),
            'can' => [
                'create' => $request->user()->can('create', Subject::class),
                'update' => $request->user()->can('update', new Subject()),
                'delete' => $request->user()->can('delete', new Subject()),
                'restore' => $request->user()->can('restoreAny', Subject::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', Subject::class),
            ],
        ]);
    }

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