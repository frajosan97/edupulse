<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\ChartOfAccountFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\StoreChartOfAccountRequest;
use App\Http\Requests\Tenant\Finance\UpdateChartOfAccountRequest;
use App\Http\Resources\Tenant\Finance\ChartOfAccountResource;
use App\Models\ChartOfAccount;
use App\Services\Tenant\Finance\ChartOfAccountService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ChartOfAccountController extends Controller
{
    public function __construct(
        private readonly ChartOfAccountService $accounts,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', ChartOfAccount::class);

        $filters = ChartOfAccountFilters::fromRequest($request);
        $paginator = $this->accounts->paginate($filters);
        $user = $request->user();

        return Inertia::render('finance/chart-of-accounts/index', [
            'accounts' => [
                'data' => ChartOfAccountResource::collection($paginator->items())->resolve(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'filters' => $filters->toQueryParams(),
            'options' => $this->accounts->formOptions(),
            'can' => [
                'create' => $user->can('create', ChartOfAccount::class),
            ],
            'abilities' => collect($paginator->items())
                ->mapWithKeys(fn(ChartOfAccount $account): array => [
                    $account->id => [
                        'update' => !$account->is_system_account && $user->can('update', $account),
                        'delete' => !$account->is_system_account && $user->can('delete', $account),
                    ],
                ])
                ->all(),
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', ChartOfAccount::class);

        return Inertia::render('finance/chart-of-accounts/create', [
            'options' => $this->accounts->formOptions(),
        ]);
    }

    public function store(StoreChartOfAccountRequest $request): RedirectResponse
    {
        try {
            $account = $this->accounts->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Account created successfully.'),
            ]);

            return redirect()->route('chart-of-accounts.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function show(Request $request, ChartOfAccount $chartOfAccount): Response
    {
        $this->authorize('view', $chartOfAccount);

        $account = $this->accounts->loadForShow($chartOfAccount);
        $user = $request->user();

        return Inertia::render('finance/chart-of-accounts/show', [
            'account' => (new ChartOfAccountResource($account))->resolve(),
            'balance' => $this->accounts->balance($account),
            'can' => [
                'update' => !$account->is_system_account && $user->can('update', $account),
                'delete' => !$account->is_system_account && $user->can('delete', $account),
            ],
        ]);
    }

    public function edit(ChartOfAccount $chartOfAccount): Response
    {
        $this->authorize('update', $chartOfAccount);

        return Inertia::render('finance/chart-of-accounts/edit', [
            'account' => (new ChartOfAccountResource($chartOfAccount))->resolve(),
            'options' => $this->accounts->formOptions(),
        ]);
    }

    public function update(UpdateChartOfAccountRequest $request, ChartOfAccount $chartOfAccount): RedirectResponse
    {
        try {
            $this->accounts->update($chartOfAccount, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Account updated successfully.'),
            ]);

            return redirect()->route('chart-of-accounts.show', $chartOfAccount);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(ChartOfAccount $chartOfAccount): RedirectResponse
    {
        $this->authorize('delete', $chartOfAccount);

        try {
            $this->accounts->delete($chartOfAccount);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Account deleted successfully.'),
            ]);

            return redirect()->route('chart-of-accounts.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function balance(ChartOfAccount $chartOfAccount): JsonResponse
    {
        $this->authorize('view', $chartOfAccount);

        return response()->json([
            'account_id' => $chartOfAccount->id,
            'account_code' => $chartOfAccount->account_code,
            'balance' => $this->accounts->balance($chartOfAccount),
        ]);
    }
}