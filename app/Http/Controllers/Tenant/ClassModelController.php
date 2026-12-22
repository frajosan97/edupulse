<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\ClassModelFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreClassModelRequest;
use App\Http\Requests\Tenant\UpdateClassModelRequest;
use App\Http\Resources\Tenant\ClassModelResource;
use App\Models\ClassModel;
use App\Models\Curriculum;
use App\Models\GradingSystem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ClassModelController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('viewAny', ClassModel::class);

        $filters = ClassModelFilters::fromRequest($request, ClassModel::SORTS);

        $query = ClassModel::query()
            ->with(['curriculum:id,name,code', 'gradingSystem:id,name,code,type'])
            ->withCount(['streams', 'classStreams', 'enrolments'])
            ->filtered($filters->toArray());

        $classes = $query
            ->paginate($filters->perPage)
            ->withQueryString();

        $curricula = Curriculum::query()
            ->orderBy('name')
            ->get(['id', 'name', 'code']);

        $gradingSystems = GradingSystem::query()
            ->active()
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'type']);

        return Inertia::render('primary_secondary/classes', [
            'classes' => $classes->through(
                fn($class) => (new ClassModelResource($class))->resolve()
            ),
            'curricula' => $curricula,
            'gradingSystems' => $gradingSystems,
            'filters' => $filters->toArray(),
            'can' => [
                'create' => $request->user()->can('create', ClassModel::class),
                'update' => $request->user()->can('update', new ClassModel()),
                'delete' => $request->user()->can('delete', new ClassModel()),
            ],
        ]);
    }

    public function store(StoreClassModelRequest $request): RedirectResponse
    {
        $data = $request->validated();

        try {
            ClassModel::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Class created successfully.'),
            ]);

            return redirect()->route('classes.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create class.'),
            ]);

            return back()->withInput();
        }
    }

    public function update(
        UpdateClassModelRequest $request,
        ClassModel $class,
    ): RedirectResponse {
        $this->authorize('update', $class);

        $data = $request->validated();

        try {
            $class->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Class updated successfully.'),
            ]);

            return redirect()->route('classes.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update class.'),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(ClassModel $class): RedirectResponse
    {
        $this->authorize('delete', $class);

        try {
            $class->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Class deleted successfully.'),
            ]);

            return redirect()->route('classes.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete class.'),
            ]);

            return back();
        }
    }
}