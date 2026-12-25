<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\ExpenseCategoryFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\StoreExpenseCategoryRequest;
use App\Http\Requests\Tenant\Finance\UpdateExpenseCategoryRequest;
use App\Http\Resources\Tenant\Finance\ExpenseCategoryResource;
use App\Models\ExpenseCategory;
use App\Services\Tenant\Finance\ExpenseCategoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ExpenseCategoryController extends Controller
{
    public function __construct(
        private readonly ExpenseCategoryService $categories,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', ExpenseCategory::class);

        $filters = ExpenseCategoryFilters::fromRequest($request);
        $paginator = $this->categories->paginate($filters);
        $user = $request->user();

        return Inertia::render('finance/expense-categories/index', [
            'categories' => [
                'data' => ExpenseCategoryResource::collection($paginator->items())->resolve(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'filters' => $filters->toQueryParams(),
            'options' => $this->categories->formOptions(),
            'can' => [
                'create' => $user->can('create', ExpenseCategory::class),
            ],
            'abilities' => collect($paginator->items())
                ->mapWithKeys(fn(ExpenseCategory $c): array => [
                    $c->id => [
                        'update' => $user->can('update', $c),
                        'delete' => $user->can('delete', $c),
                    ],
                ])
                ->all(),
        ]);
    }

    public function store(StoreExpenseCategoryRequest $request): RedirectResponse
    {
        try {
            $this->categories->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Expense category created successfully.'),
            ]);

            return redirect()->route('expense-categories.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function update(UpdateExpenseCategoryRequest $request, ExpenseCategory $expenseCategory): RedirectResponse
    {
        try {
            $this->categories->update($expenseCategory, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Expense category updated successfully.'),
            ]);

            return redirect()->route('expense-categories.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(ExpenseCategory $expenseCategory): RedirectResponse
    {
        $this->authorize('delete', $expenseCategory);

        try {
            $this->categories->delete($expenseCategory);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Expense category deleted successfully.'),
            ]);

            return redirect()->route('expense-categories.index');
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