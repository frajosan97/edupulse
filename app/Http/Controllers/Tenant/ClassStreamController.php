<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\ClassStreamFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreClassStreamRequest;
use App\Http\Requests\Tenant\UpdateClassStreamRequest;
use App\Http\Resources\Tenant\ClassStreamResource;
use App\Models\ClassModel;
use App\Models\ClassStream;
use App\Models\Stream;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ClassStreamController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('viewAny', ClassStream::class);

        $filters = ClassStreamFilters::fromRequest($request, ClassStream::SORTS);

        $query = ClassStream::query()
            ->with(['class:id,name,code', 'stream:id,name,code'])
            ->filtered($filters->toArray());

        $classStreams = $query
            ->paginate($filters->perPage)
            ->withQueryString();

        $classes = ClassModel::query()
            ->orderBy('name')
            ->get(['id', 'name', 'code']);

        $streams = Stream::query()
            ->active()
            ->orderBy('name')
            ->get(['id', 'name', 'code']);

        return Inertia::render('primary_secondary/class-streams', [
            'classStreams' => $classStreams->through(
                fn($cs) => (new ClassStreamResource($cs))->resolve()
            ),
            'classes' => $classes,
            'streams' => $streams,
            'filters' => $filters->toArray(),
            'can' => [
                'create' => $request->user()->can('create', ClassStream::class),
                'update' => $request->user()->can('update', new ClassStream()),
                'delete' => $request->user()->can('delete', new ClassStream()),
            ],
        ]);
    }

    public function store(StoreClassStreamRequest $request): RedirectResponse
    {
        $data = $request->validated();

        try {
            ClassStream::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Class stream created successfully.'),
            ]);

            return redirect()->route('class-streams.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create class stream.'),
            ]);

            return back()->withInput();
        }
    }

    public function update(
        UpdateClassStreamRequest $request,
        ClassStream $classStream,
    ): RedirectResponse {
        $this->authorize('update', $classStream);

        $data = $request->validated();

        try {
            $classStream->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Class stream updated successfully.'),
            ]);

            return redirect()->route('class-streams.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update class stream.'),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(ClassStream $classStream): RedirectResponse
    {
        $this->authorize('delete', $classStream);

        try {
            $classStream->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Class stream deleted successfully.'),
            ]);

            return redirect()->route('class-streams.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete class stream.'),
            ]);

            return back();
        }
    }
}