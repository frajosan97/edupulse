<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\PaymentFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\AllocatePaymentRequest;
use App\Http\Requests\Tenant\Finance\ReversePaymentRequest;
use App\Http\Requests\Tenant\Finance\StorePaymentRequest;
use App\Http\Requests\Tenant\Finance\UpdatePaymentRequest;
use App\Http\Resources\Tenant\Finance\PaymentResource;
use App\Models\Payment;
use App\Services\Tenant\Finance\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class PaymentController extends Controller
{
    public function __construct(
        private readonly PaymentService $payments,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Payment::class);

        $filters = PaymentFilters::fromRequest($request);
        $paginator = $this->payments->paginate($filters);
        $summary = $this->payments->summary($filters);
        $user = $request->user();

        return Inertia::render('finance/payments/index', [
            'payments' => [
                'data' => PaymentResource::collection($paginator->items())->resolve(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'filters' => $filters->toQueryParams(),
            'summary' => $summary,
            'options' => $this->payments->formOptions(),
            'can' => [
                'create' => $user->can('create', Payment::class),
            ],
            'abilities' => collect($paginator->items())
                ->mapWithKeys(fn(Payment $p): array => [
                    $p->id => [
                        'update' => $p->status === Payment::STATUS_COMPLETED && $user->can('update', $p),
                        'reverse' => $p->status === Payment::STATUS_COMPLETED && $user->can('reverse', $p),
                        'delete' => $p->status === Payment::STATUS_PENDING && $user->can('delete', $p),
                    ],
                ])
                ->all(),
        ]);
    }

    public function create(Request $request): Response
    {
        $this->authorize('create', Payment::class);

        return Inertia::render('finance/payments/create', [
            'options' => $this->payments->formOptions(),
            'prefill' => $request->only(['student_id', 'invoice_id', 'amount']),
        ]);
    }

    public function store(StorePaymentRequest $request): RedirectResponse
    {
        try {
            $payment = $this->payments->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Payment :receipt recorded successfully.', [
                    'receipt' => $payment->receipt_number,
                ]),
            ]);
            Inertia::flash('auto_print', true);

            return redirect()->route('payments.show', [
                'payment' => $payment,
                'print' => 1,
            ]);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function show(Request $request, Payment $payment): Response
    {
        $this->authorize('view', $payment);

        $payment = $this->payments->loadForShow($payment);
        $user = $request->user();

        return Inertia::render('finance/payments/show', [
            'payment' => (new PaymentResource($payment))->resolve(),
            'can' => [
                'reverse' => $payment->status === Payment::STATUS_COMPLETED && $user->can('reverse', $payment),
                'delete' => $payment->status === Payment::STATUS_PENDING && $user->can('delete', $payment),
            ],
        ]);
    }

    public function update(UpdatePaymentRequest $request, Payment $payment): RedirectResponse
    {
        try {
            $this->payments->update($payment, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Payment updated successfully.'),
            ]);

            return redirect()->route('payments.show', $payment);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function allocate(AllocatePaymentRequest $request, Payment $payment): RedirectResponse
    {
        try {
            $this->payments->allocate($payment, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Payment allocated successfully.'),
            ]);

            return redirect()->route('payments.show', $payment);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function reverse(ReversePaymentRequest $request, Payment $payment): RedirectResponse
    {
        try {
            $this->payments->reverse($payment, $request->validated('reason'));

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Payment reversed successfully.'),
            ]);

            return redirect()->route('payments.show', $payment);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function destroy(Payment $payment): RedirectResponse
    {
        $this->authorize('delete', $payment);

        try {
            $this->payments->delete($payment);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Payment deleted successfully.'),
            ]);

            return redirect()->route('payments.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function receipt(Payment $payment): JsonResponse
    {
        $this->authorize('view', $payment);

        $payment = $this->payments->loadForReceipt($payment);

        $allocated = (float) $payment->allocations->sum('amount');
        $total = (float) $payment->amount;
        $receiver = $payment->receiver?->name
            ?? (trim(($payment->receiver?->first_name ?? '') . ' ' . ($payment->receiver?->last_name ?? '')) ?: null);

        return response()->json([
            'receipt_number' => $payment->receipt_number,
            'status' => $payment->status,
            'paid_at' => $payment->paid_at?->toIso8601String(),
            'amount' => $total,
            'allocated_amount' => $allocated,
            'unallocated_amount' => max(0.0, $total - $allocated),
            'currency' => $payment->currency,
            'payment_method' => $payment->paymentMethod ? [
                'id' => $payment->paymentMethod->id,
                'type' => $payment->paymentMethod->type,
                'name' => $payment->paymentMethod->name,
            ] : null,
            'reference_number' => $payment->reference_number,
            'notes' => $payment->notes,
            'student' => $payment->student ? [
                'admission_number' => $payment->student->admission_number,
                'name' => trim("{$payment->student->user?->first_name} {$payment->student->user?->last_name}"),
            ] : null,
            'financial_account' => $payment->financialAccount ? [
                'name' => $payment->financialAccount->name,
                'account_type' => $payment->financialAccount->account_type,
            ] : null,
            'received_by' => $receiver,
            'allocations' => $payment->allocations->map(fn($a): array => [
                'invoice_number' => $a->invoice?->invoice_number,
                'amount' => (float) $a->amount,
                'allocated_at' => $a->allocated_at?->toIso8601String(),
            ])->all(),
        ]);
    }
}