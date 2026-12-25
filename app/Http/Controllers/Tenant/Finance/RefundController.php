<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\RefundFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\RejectRefundRequest;
use App\Http\Requests\Tenant\Finance\StoreRefundRequest;
use App\Http\Requests\Tenant\Finance\UpdateRefundRequest;
use App\Http\Resources\Tenant\Finance\RefundResource;
use App\Models\Refund;
use App\Services\Tenant\Finance\RefundService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class RefundController extends Controller
{
    public function __construct(
        private readonly RefundService $refunds,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Refund::class);

        $filters = RefundFilters::fromRequest($request);
        $paginator = $this->refunds->paginate($filters);
        $user = $request->user();

        return Inertia::render('finance/refunds/index', [
            'refunds' => [
                'data' => RefundResource::collection($paginator->items())->resolve(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'filters' => $filters->toQueryParams(),
            'options' => $this->refunds->formOptions(),
            'can' => [
                'create' => $user->can('create', Refund::class),
            ],
            'abilities' => collect($paginator->items())
                ->mapWithKeys(fn(Refund $r): array => [
                    $r->id => [
                        'update' => $r->status === 'pending' && $user->can('update', $r),
                        'approve' => $r->status === 'pending' && $user->can('approve', $r),
                        'reject' => in_array($r->status, ['pending', 'approved'], true) && $user->can('reject', $r),
                        'process' => $r->status === 'approved' && $user->can('process', $r),
                        'cancel' => !in_array($r->status, ['processed', 'cancelled'], true) && $user->can('cancel', $r),
                        'delete' => in_array($r->status, ['pending', 'rejected', 'cancelled'], true) && $user->can('delete', $r),
                    ],
                ])
                ->all(),
        ]);
    }

    public function store(StoreRefundRequest $request): RedirectResponse
    {
        try {
            $refund = $this->refunds->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Refund :number created.', ['number' => $refund->refund_number]),
            ]);

            return redirect()->route('refunds.show', $refund);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function show(Request $request, Refund $refund): Response
    {
        $this->authorize('view', $refund);

        $refund = $this->refunds->loadForShow($refund);
        $user = $request->user();

        return Inertia::render('finance/refunds/show', [
            'refund' => (new RefundResource($refund))->resolve(),
            'options' => $this->refunds->formOptions(),
            'can' => [
                'update' => $refund->status === 'pending' && $user->can('update', $refund),
                'approve' => $refund->status === 'pending' && $user->can('approve', $refund),
                'reject' => in_array($refund->status, ['pending', 'approved'], true) && $user->can('reject', $refund),
                'process' => $refund->status === 'approved' && $user->can('process', $refund),
                'cancel' => !in_array($refund->status, ['processed', 'cancelled'], true) && $user->can('cancel', $refund),
                'delete' => in_array($refund->status, ['pending', 'rejected', 'cancelled'], true) && $user->can('delete', $refund),
            ],
        ]);
    }

    public function update(UpdateRefundRequest $request, Refund $refund): RedirectResponse
    {
        try {
            $this->refunds->update($refund, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Refund updated successfully.'),
            ]);

            return redirect()->route('refunds.show', $refund);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function approve(Refund $refund): RedirectResponse
    {
        $this->authorize('approve', $refund);

        try {
            $this->refunds->approve($refund);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Refund approved.'),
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

    public function reject(RejectRefundRequest $request, Refund $refund): RedirectResponse
    {
        try {
            $this->refunds->reject($refund, $request->validated('notes'));

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Refund rejected.'),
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

    public function process(Refund $refund): RedirectResponse
    {
        $this->authorize('process', $refund);

        try {
            $this->refunds->process($refund);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Refund processed.'),
            ]);

            return redirect()->route('refunds.show', $refund);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function cancel(Refund $refund): RedirectResponse
    {
        $this->authorize('cancel', $refund);

        try {
            $this->refunds->cancel($refund);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Refund cancelled.'),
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

    public function destroy(Refund $refund): RedirectResponse
    {
        $this->authorize('delete', $refund);

        try {
            $this->refunds->delete($refund);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Refund deleted.'),
            ]);

            return redirect()->route('refunds.index');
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