<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\FeeCategoryFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\StoreFeeCategoryRequest;
use App\Http\Requests\Tenant\Finance\UpdateFeeCategoryRequest;
use App\Http\Resources\Tenant\Finance\FeeCategoryResource;
use App\Models\FeeCategory;
use App\Services\Tenant\Finance\FeeCategoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class FeeCategoryController extends Controller
{
    public function __construct(
        private readonly FeeCategoryService $categories,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', FeeCategory::class);

        $filters = FeeCategoryFilters::fromRequest($request);
        $paginator = $this->categories->paginate($filters);
        $user = $request->user();

        return Inertia::render('finance/fee-categories/index', [
            'categories' => [
                'data' => FeeCategoryResource::collection($paginator->items())->resolve(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'filters' => $filters->toQueryParams(),
            'can' => [
                'create' => $user->can('create', FeeCategory::class),
            ],
            'abilities' => collect($paginator->items())
                ->mapWithKeys(fn(FeeCategory $category): array => [
                    $category->id => [
                        'update' => $user->can('update', $category),
                        'delete' => $user->can('delete', $category),
                    ],
                ])
                ->all(),
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', FeeCategory::class);

        return Inertia::render('finance/fee-categories/create');
    }

    public function store(StoreFeeCategoryRequest $request): RedirectResponse
    {
        try {
            $this->categories->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Fee category created successfully.'),
            ]);

            return redirect()->route('fee-categories.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function edit(FeeCategory $feeCategory): Response
    {
        $this->authorize('update', $feeCategory);

        return Inertia::render('finance/fee-categories/edit', [
            'category' => (new FeeCategoryResource($feeCategory))->resolve(),
        ]);
    }

    public function update(UpdateFeeCategoryRequest $request, FeeCategory $feeCategory): RedirectResponse
    {
        try {
            $this->categories->update($feeCategory, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Fee category updated successfully.'),
            ]);

            return redirect()->route('fee-categories.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(FeeCategory $feeCategory): RedirectResponse
    {
        $this->authorize('delete', $feeCategory);

        try {
            $this->categories->delete($feeCategory);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Fee category deleted successfully.'),
            ]);

            return redirect()->route('fee-categories.index');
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