<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\FinanceVendorFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\StoreFinanceVendorRequest;
use App\Http\Requests\Tenant\Finance\UpdateFinanceVendorRequest;
use App\Http\Resources\Tenant\Finance\FinanceVendorResource;
use App\Models\FinanceVendor;
use App\Services\Tenant\Finance\FinanceVendorService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class FinanceVendorController extends Controller
{
    public function __construct(
        private readonly FinanceVendorService $vendors,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', FinanceVendor::class);

        $filters = FinanceVendorFilters::fromRequest($request);
        $paginator = $this->vendors->paginate($filters);
        $user = $request->user();

        return Inertia::render('finance/vendors/index', [
            'vendors' => [
                'data' => FinanceVendorResource::collection($paginator->items())->resolve(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'filters' => $filters->toQueryParams(),
            'can' => [
                'create' => $user->can('create', FinanceVendor::class),
            ],
            'abilities' => collect($paginator->items())
                ->mapWithKeys(fn(FinanceVendor $v): array => [
                    $v->id => [
                        'update' => $user->can('update', $v),
                        'delete' => $user->can('delete', $v),
                    ],
                ])
                ->all(),
        ]);
    }

    public function show(Request $request, FinanceVendor $vendor): Response
    {
        $this->authorize('view', $vendor);

        $vendor = $this->vendors->loadForShow($vendor);
        $user = $request->user();

        return Inertia::render('finance/vendors/show', [
            'vendor' => (new FinanceVendorResource($vendor))->resolve(),
            'can' => [
                'update' => $user->can('update', $vendor),
                'delete' => $user->can('delete', $vendor),
            ],
        ]);
    }

    public function store(StoreFinanceVendorRequest $request): RedirectResponse
    {
        try {
            $this->vendors->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Supplier created successfully.'),
            ]);

            return redirect()->route('vendors.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function update(UpdateFinanceVendorRequest $request, FinanceVendor $vendor): RedirectResponse
    {
        try {
            $this->vendors->update($vendor, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Supplier updated successfully.'),
            ]);

            return redirect()->route('vendors.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(FinanceVendor $vendor): RedirectResponse
    {
        $this->authorize('delete', $vendor);

        try {
            $this->vendors->delete($vendor);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Supplier deleted successfully.'),
            ]);

            return redirect()->route('vendors.index');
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