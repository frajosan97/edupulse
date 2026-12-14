<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\PathwayFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StorePathwayRequest;
use App\Http\Requests\Tenant\UpdatePathwayRequest;
use App\Http\Resources\Tenant\PathwayResource;
use App\Models\Curriculum;
use App\Models\Pathway;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class PathwayController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = PathwayFilters::fromRequest($request, Pathway::SORTS);

        $query = Pathway::query()
            ->with('curriculum:id,name,code')
            ->withCount('subjects')
            ->filtered($filters->toArray());

        $pathways = $query->paginate($filters->perPage)->withQueryString();

        $curricula = Curriculum::query()
            ->orderBy('name')
            ->get(['id', 'name', 'code']);

        return Inertia::render('primary_secondary/pathways', [
            'pathways' => $pathways->through(
                fn($p) => (new PathwayResource($p))->resolve()
            ),
            'curricula' => $curricula,
            'filters' => $filters->toArray(),
            'can' => [
                'create' => $request->user()->can('create', Pathway::class),
                'update' => $request->user()->can('update', new Pathway()),
                'delete' => $request->user()->can('delete', new Pathway()),
            ],
        ]);
    }

    public function store(StorePathwayRequest $request): RedirectResponse
    {
        $data = $request->validated();

        try {
            Pathway::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Pathway created successfully.'),
            ]);

            return redirect()->route('pathways.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create pathway: ' . $exception->getMessage()),
            ]);

            return back()->withInput();
        }
    }

    public function update(
        UpdatePathwayRequest $request,
        Pathway $pathway,
    ): RedirectResponse {
        $this->authorize('update', $pathway);

        $data = $request->validated();

        try {
            $pathway->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Pathway updated successfully.'),
            ]);

            return redirect()->route('pathways.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update pathway.'),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(Pathway $pathway): RedirectResponse
    {
        $this->authorize('delete', $pathway);

        try {
            $pathway->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Pathway deleted successfully.'),
            ]);

            return redirect()->route('pathways.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete pathway.'),
            ]);

            return back();
        }
    }
}