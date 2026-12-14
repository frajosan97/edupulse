<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\GradingClassificationFilters;
use App\Data\Tenant\GradingScaleFilters;
use App\Data\Tenant\GradingSystemFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreGradingSystemRequest;
use App\Http\Requests\Tenant\UpdateGradingSystemRequest;
use App\Http\Resources\Tenant\GradingClassificationResource;
use App\Http\Resources\Tenant\GradingScaleResource;
use App\Http\Resources\Tenant\GradingSystemResource;
use App\Models\GradingClassification;
use App\Models\GradingScale;
use App\Models\GradingSystem;
use App\Models\SchoolProfile;
use App\Support\GradingDefaults;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class GradingSystemController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = GradingSystemFilters::fromRequest($request, GradingSystem::SORTS);

        $query = GradingSystem::query()
            ->withCount(['scales', 'classifications'])
            ->filtered($filters->toArray())
            ->when($filters->trashed === 'only', fn($q) => $q->onlyTrashed())
            ->when($filters->trashed === 'with', fn($q) => $q->withTrashed());

        $gradingSystems = $query
            ->paginate($filters->perPage)
            ->withQueryString();

        return Inertia::render('common/grading-systems/index', [
            'gradingSystems' => $gradingSystems->through(
                fn($system) => (new GradingSystemResource($system))->resolve()
            ),
            'filters' => $filters->toArray(),
            'can' => [
                'create' => $request->user()->can('create', GradingSystem::class),
                'update' => $request->user()->can('update', new GradingSystem()),
                'delete' => $request->user()->can('delete', new GradingSystem()),
                'restore' => $request->user()->can('restoreAny', GradingSystem::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', GradingSystem::class),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Show — system + paginated scales & classifications (tabbed UI)
    |--------------------------------------------------------------------------
    */

    public function show(Request $request, GradingSystem $gradingSystem): Response
    {
        $this->authorize('view', $gradingSystem);

        $gradingSystem->loadCount(['scales', 'classifications']);

        $scaleFilters = GradingScaleFilters::fromRequest(
            $request,
            GradingScale::SORTS
        );
        $classificationFilters = GradingClassificationFilters::fromRequest(
            $request,
            GradingClassification::SORTS
        );

        $scales = $gradingSystem->scales()
            ->with('gradingSystem:id,name,code,type')
            ->filtered([
                'search' => $scaleFilters->search,
                'grading_system_id' => $gradingSystem->id,
                'sort' => $scaleFilters->sort,
                'dir' => $scaleFilters->dir,
            ])
            ->when($scaleFilters->trashed === 'only', fn($q) => $q->onlyTrashed())
            ->when($scaleFilters->trashed === 'with', fn($q) => $q->withTrashed())
            ->paginate($scaleFilters->perPage)
            ->withQueryString()
            ->through(fn($s) => (new GradingScaleResource($s))->resolve());

        $classifications = $gradingSystem->classifications()
            ->with('gradingSystem:id,name,code,type')
            ->filtered([
                'search' => $classificationFilters->search,
                'grading_system_id' => $gradingSystem->id,
                'sort' => $classificationFilters->sort,
                'dir' => $classificationFilters->dir,
            ])
            ->when($classificationFilters->trashed === 'only', fn($q) => $q->onlyTrashed())
            ->when($classificationFilters->trashed === 'with', fn($q) => $q->withTrashed())
            ->paginate($classificationFilters->perPage)
            ->withQueryString()
            ->through(fn($c) => (new GradingClassificationResource($c))->resolve());

        return Inertia::render('common/grading-systems/show', [
            'gradingSystem' => (new GradingSystemResource($gradingSystem))->resolve(),
            'scales' => $scales,
            'classifications' => $classifications,
            'filters' => [
                'scales' => $scaleFilters->toArray(),
                'classifications' => $classificationFilters->toArray(),
            ],
            'can' => [
                'update' => $request->user()->can('update', $gradingSystem),
                'delete' => $request->user()->can('delete', $gradingSystem),
                'createScale' => $request->user()->can('create', GradingScale::class),
                'updateScale' => $request->user()->can('update', new GradingScale()),
                'deleteScale' => $request->user()->can('delete', new GradingScale()),
                'createClassification' => $request->user()->can('create', GradingClassification::class),
                'updateClassification' => $request->user()->can('update', new GradingClassification()),
                'deleteClassification' => $request->user()->can('delete', new GradingClassification()),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store — auto-seeds default scales & classifications for the type
    |--------------------------------------------------------------------------
    */

    public function store(StoreGradingSystemRequest $request): RedirectResponse
    {
        $data = $request->validated();

        // Optional opt-out — see StoreGradingSystemRequest.
        $withDefaults = (bool) ($data['with_defaults'] ?? true);
        unset($data['with_defaults']);

        try {
            DB::transaction(function () use ($data, $withDefaults): void {
                $system = GradingSystem::query()->create($data);

                if (!empty($data['is_default'])) {
                    $system->makeDefault();
                }

                if ($withDefaults) {
                    $this->seedDefaults($system);
                }
            });

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => $withDefaults
                    ? __('Grading system created with default scales and classifications.')
                    : __('Grading system created successfully.'),
            ]);

            return redirect()->route('grading-systems.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create grading system: ' . $exception->getMessage()),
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
        UpdateGradingSystemRequest $request,
        GradingSystem $gradingSystem,
    ): RedirectResponse {
        $this->authorize('update', $gradingSystem);

        $data = $request->validated();

        try {
            $gradingSystem->update($data);

            if (!empty($data['is_default'])) {
                $gradingSystem->makeDefault();
            }

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading system updated successfully.'),
            ]);

            return redirect()->route('grading-systems.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update grading system.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy / Restore / ForceDestroy
    |--------------------------------------------------------------------------
    */

    public function destroy(GradingSystem $gradingSystem): RedirectResponse
    {
        $this->authorize('delete', $gradingSystem);

        try {
            $gradingSystem->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading system deleted successfully.'),
            ]);

            return redirect()->route('grading-systems.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete grading system.'),
            ]);

            return back();
        }
    }

    public function restore(int $id): RedirectResponse
    {
        $gradingSystem = GradingSystem::withTrashed()->findOrFail($id);

        $this->authorize('restore', $gradingSystem);

        try {
            $gradingSystem->restore();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading system restored successfully.'),
            ]);

            return redirect()->route('grading-systems.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore grading system.'),
            ]);

            return back();
        }
    }

    public function forceDestroy(int $id): RedirectResponse
    {
        $gradingSystem = GradingSystem::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $gradingSystem);

        try {
            DB::transaction(fn() => $gradingSystem->forceDelete());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading system permanently deleted.'),
            ]);

            return redirect()->route('grading-systems.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete grading system.'),
            ]);

            return back();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Reseed defaults (optional, idempotent)
    |--------------------------------------------------------------------------
    */

    public function reseedDefaults(GradingSystem $gradingSystem): RedirectResponse
    {
        $this->authorize('update', $gradingSystem);

        $created = 0;

        try {
            $institution = SchoolProfile::institutionType();

            DB::transaction(function () use ($gradingSystem, $institution, &$created): void {
                foreach (GradingDefaults::scales($gradingSystem->type) as $scale) {
                    $exists = $gradingSystem->scales()
                        ->where('grade', $scale['grade'])
                        ->exists();

                    if (!$exists) {
                        $gradingSystem->scales()->create($scale);
                        $created++;
                    }
                }

                foreach (GradingDefaults::classifications($gradingSystem->type, $institution) as $classification) {
                    $exists = $gradingSystem->classifications()
                        ->where('name', $classification['name'])
                        ->exists();

                    if (!$exists) {
                        $gradingSystem->classifications()->create($classification);
                        $created++;
                    }
                }
            });

            Inertia::flash('toast', [
                'type' => $created > 0 ? 'success' : 'info',
                'message' => $created > 0
                    ? __("Added {$created} missing default record(s).")
                    : __('All defaults are already present.'),
            ]);

            return back();
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to reseed defaults: ' . $exception->getMessage()),
            ]);

            return back();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    /**
     * Seed the canonical scales and classifications for the system's type.
     * Called inside the store transaction so partial seeding rolls back.
     */
    private function seedDefaults(GradingSystem $system): void
    {
        $institution = SchoolProfile::institutionType();

        $scales = GradingDefaults::scales($system->type);

        if (!empty($scales)) {
            $system->scales()->createMany($scales);
        }

        $classifications = GradingDefaults::classifications($system->type, $institution);

        if (!empty($classifications)) {
            $system->classifications()->createMany($classifications);
        }
    }
}