<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\FeeStructureFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\StoreFeeStructureRequest;
use App\Http\Requests\Tenant\Finance\UpdateFeeStructureRequest;
use App\Http\Resources\Tenant\Finance\FeeStructureItemResource;
use App\Http\Resources\Tenant\Finance\FeeStructureResource;
use App\Models\FeeStructure;
use App\Services\Tenant\Finance\FeeStructureService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class FeeStructureController extends Controller
{
    public function __construct(
        private readonly FeeStructureService $structures,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', FeeStructure::class);

        $filters = FeeStructureFilters::fromRequest($request);
        $paginator = $this->structures->paginate($filters);
        $user = $request->user();

        return Inertia::render('finance/fee-structures/index', [
            'structures' => [
                'data' => FeeStructureResource::collection($paginator->items())->resolve(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'filters' => $filters->toQueryParams(),
            'options' => $this->structures->formOptions(),
            'can' => [
                'create' => $user->can('create', FeeStructure::class),
            ],
            'abilities' => collect($paginator->items())
                ->mapWithKeys(fn(FeeStructure $s): array => [
                    $s->id => [
                        'update' => $user->can('update', $s),
                        'delete' => $user->can('delete', $s) && $this->structures->canDelete($s),
                    ],
                ])
                ->all(),
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', FeeStructure::class);

        return Inertia::render('finance/fee-structures/create', [
            'options' => $this->structures->formOptions(),
        ]);
    }

    public function store(StoreFeeStructureRequest $request): RedirectResponse
    {
        try {
            $structure = $this->structures->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Fee structure created successfully.'),
            ]);

            return redirect()->route('fee-structures.show', $structure);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function show(Request $request, FeeStructure $feeStructure): Response
    {
        $this->authorize('view', $feeStructure);

        $structure = $this->structures->loadForShow($feeStructure);
        $user = $request->user();

        return Inertia::render('finance/fee-structures/show', [
            'structure' => (new FeeStructureResource($structure))->resolve(),
            'total_amount' => $this->structures->totalAmount($structure),
            'options' => $this->structures->formOptions(),
            'can' => [
                'update' => $user->can('update', $structure),
                'delete' => $user->can('delete', $structure) && $this->structures->canDelete($structure),
                'editItems' => $user->can('update', $structure) && $this->structures->canEditItems($structure),
            ],
        ]);
    }

    public function edit(FeeStructure $feeStructure): Response
    {
        $this->authorize('update', $feeStructure);

        $structure = $this->structures->loadForEdit($feeStructure);

        return Inertia::render('finance/fee-structures/edit', [
            'structure' => (new FeeStructureResource($structure))->resolve(),
            'options' => $this->structures->formOptions(),
        ]);
    }

    public function update(UpdateFeeStructureRequest $request, FeeStructure $feeStructure): RedirectResponse
    {
        try {
            $this->structures->update($feeStructure, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Fee structure updated successfully.'),
            ]);

            return redirect()->route('fee-structures.show', $feeStructure);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(FeeStructure $feeStructure): RedirectResponse
    {
        $this->authorize('delete', $feeStructure);

        try {
            $this->structures->delete($feeStructure);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Fee structure deleted successfully.'),
            ]);

            return redirect()->route('fee-structures.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function items(FeeStructure $feeStructure): JsonResponse
    {
        $this->authorize('view', $feeStructure);

        $items = $feeStructure->items()
            ->with('category:id,name')
            ->orderBy('display_order')
            ->get();

        return response()->json(
            FeeStructureItemResource::collection($items)->resolve()
        );
    }

    public function activate(FeeStructure $feeStructure): RedirectResponse
    {
        $this->authorize('update', $feeStructure);

        try {
            $feeStructure->update(['status' => 'active']);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Fee structure activated.'),
            ]);

            return back();
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function deactivate(FeeStructure $feeStructure): RedirectResponse
    {
        $this->authorize('update', $feeStructure);

        try {
            $feeStructure->update(['status' => 'inactive']);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Fee structure deactivated.'),
            ]);

            return back();
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }
}