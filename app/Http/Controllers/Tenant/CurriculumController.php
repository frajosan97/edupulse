<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\CurriculumFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreCurriculumRequest;
use App\Http\Requests\Tenant\UpdateCurriculumRequest;
use App\Http\Resources\Tenant\CurriculumResource;
use App\Models\Curriculum;
use App\Models\GradingSystem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class CurriculumController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = CurriculumFilters::fromRequest($request, Curriculum::SORTS);

        $query = Curriculum::query()
            ->with('gradingSystem:id,name,code,type')
            ->withCount(['classes', 'pathways', 'subjects'])
            ->filtered($filters->toArray());

        $curricula = $query->paginate($filters->perPage)->withQueryString();

        $gradingSystems = GradingSystem::query()
            ->active()
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'type']);

        return Inertia::render('primary_secondary/curricula', [
            'curricula' => $curricula->through(
                fn($c) => (new CurriculumResource($c))->resolve()
            ),
            'gradingSystems' => $gradingSystems,
            'filters' => $filters->toArray(),
            'can' => [
                'create' => $request->user()->can('create', Curriculum::class),
                'update' => $request->user()->can('update', new Curriculum()),
                'delete' => $request->user()->can('delete', new Curriculum()),
            ],
        ]);
    }

    public function store(StoreCurriculumRequest $request): RedirectResponse
    {
        $data = $request->validated();

        try {
            $curriculum = Curriculum::query()->create($data);

            if (!empty($data['is_default'])) {
                $curriculum->makeDefault();
            }

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Curriculum created successfully.'),
            ]);

            return redirect()->route('curricula.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create curriculum: ' . $exception->getMessage()),
            ]);

            return back()->withInput();
        }
    }

    public function update(
        UpdateCurriculumRequest $request,
        Curriculum $curriculum,
    ): RedirectResponse {
        $this->authorize('update', $curriculum);

        $data = $request->validated();

        try {
            $curriculum->update($data);

            if (!empty($data['is_default'])) {
                $curriculum->makeDefault();
            }

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Curriculum updated successfully.'),
            ]);

            return redirect()->route('curricula.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update curriculum.'),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(Curriculum $curriculum): RedirectResponse
    {
        $this->authorize('delete', $curriculum);

        try {
            $curriculum->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Curriculum deleted successfully.'),
            ]);

            return redirect()->route('curricula.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete curriculum.'),
            ]);

            return back();
        }
    }
}