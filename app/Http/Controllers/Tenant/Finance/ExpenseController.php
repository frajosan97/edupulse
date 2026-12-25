<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\ExpenseFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\RejectExpenseRequest;
use App\Http\Requests\Tenant\Finance\StoreExpenseRequest;
use App\Http\Requests\Tenant\Finance\UpdateExpenseRequest;
use App\Http\Resources\Tenant\Finance\ExpenseResource;
use App\Models\Expense;
use App\Services\Tenant\Finance\ExpenseService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ExpenseController extends Controller
{
    public function __construct(
        private readonly ExpenseService $expenses,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Expense::class);

        $filters = ExpenseFilters::fromRequest($request);
        $paginator = $this->expenses->paginate($filters);
        $user = $request->user();

        return Inertia::render('finance/expenses/index', [
            'expenses' => [
                'data' => ExpenseResource::collection($paginator->items())->resolve(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'filters' => $filters->toQueryParams(),
            'options' => $this->expenses->formOptions(),
            'can' => [
                'create' => $user->can('create', Expense::class),
            ],
            'abilities' => collect($paginator->items())
                ->mapWithKeys(fn(Expense $e): array => [
                    $e->id => [
                        'update' => $user->can('update', $e),
                        'delete' => $user->can('delete', $e),
                        'approve' => $user->can('approve', $e),
                        'pay' => $user->can('pay', $e),
                        'cancel' => $user->can('cancel', $e),
                    ],
                ])
                ->all(),
        ]);
    }

    public function store(StoreExpenseRequest $request): RedirectResponse
    {
        try {
            $expense = $this->expenses->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Expense :number created.', ['number' => $expense->expense_number]),
            ]);

            return redirect()->route('expenses.show', $expense);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function show(Request $request, Expense $expense): Response
    {
        $this->authorize('view', $expense);

        $expense = $this->expenses->loadForShow($expense);
        $user = $request->user();

        return Inertia::render('finance/expenses/show', [
            'expense' => (new ExpenseResource($expense))->resolve(),
            'options' => $this->expenses->formOptions(),
            'can' => [
                'update' => $user->can('update', $expense),
                'delete' => $user->can('delete', $expense),
                'approve' => $user->can('approve', $expense),
                'pay' => $user->can('pay', $expense),
                'cancel' => $user->can('cancel', $expense),
            ],
        ]);
    }

    public function update(UpdateExpenseRequest $request, Expense $expense): RedirectResponse
    {
        try {
            $this->expenses->update($expense, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Expense updated successfully.'),
            ]);

            return redirect()->route('expenses.show', $expense);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(Expense $expense): RedirectResponse
    {
        $this->authorize('delete', $expense);

        try {
            $this->expenses->delete($expense);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Expense deleted successfully.'),
            ]);

            return redirect()->route('expenses.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function submit(Expense $expense): RedirectResponse
    {
        $this->authorize('update', $expense);

        try {
            $this->expenses->submit($expense);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Expense submitted for approval.'),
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

    public function approve(Expense $expense): RedirectResponse
    {
        $this->authorize('approve', $expense);

        try {
            $this->expenses->approve($expense);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Expense approved.'),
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

    public function reject(RejectExpenseRequest $request, Expense $expense): RedirectResponse
    {
        try {
            $this->expenses->reject($expense, $request->validated('notes'));

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Expense rejected.'),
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

    public function cancel(Expense $expense): RedirectResponse
    {
        $this->authorize('cancel', $expense);

        try {
            $this->expenses->cancel($expense);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Expense cancelled.'),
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