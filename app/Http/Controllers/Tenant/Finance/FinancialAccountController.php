<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\FinancialAccountFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\StoreFinancialAccountRequest;
use App\Http\Requests\Tenant\Finance\UpdateFinancialAccountRequest;
use App\Http\Resources\Tenant\Finance\FinancialAccountResource;
use App\Models\FinancialAccount;
use App\Services\Tenant\Finance\FinancialAccountService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class FinancialAccountController extends Controller
{
    public function __construct(
        private readonly FinancialAccountService $accounts,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', FinancialAccount::class);

        $filters = FinancialAccountFilters::fromRequest($request);
        $paginator = $this->accounts->paginate($filters);
        $user = $request->user();

        return Inertia::render('finance/financial-accounts/index', [
            'accounts' => [
                'data' => FinancialAccountResource::collection($paginator->items())->resolve(),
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
                'create' => $user->can('create', FinancialAccount::class),
            ],
            'abilities' => collect($paginator->items())
                ->mapWithKeys(fn(FinancialAccount $account): array => [
                    $account->id => [
                        'update' => $user->can('update', $account),
                        'delete' => $user->can('delete', $account),
                        'setDefault' => $user->can('update', $account) && !$account->is_default,
                    ],
                ])
                ->all(),
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', FinancialAccount::class);

        return Inertia::render('finance/financial-accounts/create', [
            'options' => $this->accounts->formOptions(),
        ]);
    }

    public function store(StoreFinancialAccountRequest $request): RedirectResponse
    {
        try {
            $this->accounts->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Financial account created successfully.'),
            ]);

            return redirect()->route('financial-accounts.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function show(Request $request, FinancialAccount $financialAccount): Response
    {
        $this->authorize('view', $financialAccount);

        $account = $this->accounts->loadForShow($financialAccount);
        $user = $request->user();

        return Inertia::render('finance/financial-accounts/show', [
            'account' => (new FinancialAccountResource($account))->resolve(),
            'can' => [
                'update' => $user->can('update', $account),
                'delete' => $user->can('delete', $account),
                'setDefault' => $user->can('update', $account) && !$account->is_default,
            ],
        ]);
    }

    public function edit(FinancialAccount $financialAccount): Response
    {
        $this->authorize('update', $financialAccount);

        return Inertia::render('finance/financial-accounts/edit', [
            'account' => (new FinancialAccountResource($financialAccount))->resolve(),
            'options' => $this->accounts->formOptions(),
        ]);
    }

    public function update(UpdateFinancialAccountRequest $request, FinancialAccount $financialAccount): RedirectResponse
    {
        try {
            $this->accounts->update($financialAccount, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Financial account updated successfully.'),
            ]);

            return redirect()->route('financial-accounts.show', $financialAccount);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(FinancialAccount $financialAccount): RedirectResponse
    {
        $this->authorize('delete', $financialAccount);

        try {
            $this->accounts->delete($financialAccount);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Financial account deleted successfully.'),
            ]);

            return redirect()->route('financial-accounts.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function setDefault(FinancialAccount $financialAccount): RedirectResponse
    {
        $this->authorize('update', $financialAccount);

        try {
            $this->accounts->setDefault($financialAccount);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Default financial account updated.'),
            ]);

            return redirect()->route('financial-accounts.show', $financialAccount);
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