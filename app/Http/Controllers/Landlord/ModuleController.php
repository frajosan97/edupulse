<?php

declare(strict_types=1);

namespace App\Http\Controllers\Landlord;

use App\Data\Landlord\ModuleFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Landlord\Module\StoreModuleRequest;
use App\Http\Requests\Landlord\Module\UpdateModuleRequest;
use App\Http\Resources\Landlord\Module\ModuleResource;
use App\Models\Landlord\Module;
use App\Services\Landlord\ModuleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ModuleController extends Controller
{
    public function __construct(
        private readonly ModuleService $modules,
    ) {
        $this->authorizeResource(Module::class, 'module');
    }

    public function index(Request $request): Response
    {
        $filters = ModuleFilters::fromRequest($request, Module::SORTS);

        $modules = $this->modules->paginate($filters);

        return Inertia::render('landlord/modules/index', [
            'modules' => $modules->through(
                fn(Module $module) => (new ModuleResource($module))->resolve()
            ),
            'filters' => $filters->toArray(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('landlord/modules/create');
    }

    public function store(StoreModuleRequest $request): RedirectResponse
    {
        $module = $this->modules->create($request->validated());

        return to_route('modules.show', $module)
            ->with('success', 'Module created successfully.');
    }

    public function show(Module $module): Response
    {
        return Inertia::render('landlord/modules/show', [
            'module' => (new ModuleResource($module))->resolve(),
        ]);
    }

    public function edit(Module $module): Response
    {
        return Inertia::render('landlord/modules/edit', [
            'module' => (new ModuleResource($module))->resolve(),
        ]);
    }

    public function update(
        UpdateModuleRequest $request,
        Module $module,
    ): RedirectResponse {
        $module = $this->modules->update($module, $request->validated());

        return to_route('modules.show', $module)
            ->with('success', 'Module updated successfully.');
    }

    public function destroy(Module $module): RedirectResponse
    {
        $this->modules->delete($module);

        return to_route('modules.index')
            ->with('success', 'Module deleted successfully.');
    }

    public function data(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Module::class);

        $filters = ModuleFilters::fromRequest($request, Module::SORTS);

        $modules = $this->modules->paginate($filters);

        return response()->json(
            $modules->through(
                fn(Module $module) => (new ModuleResource($module))->resolve()
            )
        );
    }

    public function toggleStatus(Module $module): JsonResponse
    {
        $this->authorize('toggleStatus', $module);

        $module = $this->modules->toggleStatus($module);

        return response()->json(
            (new ModuleResource($module))->resolve()
        );
    }

    public function restore(string $module): JsonResponse
    {
        $model = Module::withTrashed()->findOrFail($module);

        $this->authorize('restore', $model);

        $restored = $this->modules->restore($module);

        return response()->json(
            (new ModuleResource($restored))->resolve()
        );
    }
}
