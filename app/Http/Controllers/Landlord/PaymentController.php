<?php

declare(strict_types=1);

namespace App\Http\Controllers\Landlord;

use App\Data\Landlord\PaymentFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Landlord\Payment\StorePaymentRequest;
use App\Http\Requests\Landlord\Payment\UpdatePaymentRequest;
use App\Http\Resources\Landlord\Payment\PaymentResource;
use App\Models\Landlord\Invoice;
use App\Models\Landlord\Payment;
use App\Models\Landlord\PaymentMethod;
use App\Services\Landlord\PaymentService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PaymentController extends Controller
{
    public function __construct(
        private readonly PaymentService $payments,
    ) {
        $this->authorizeResource(Payment::class, 'payment');
    }

    public function index(Request $request): Response
    {
        $filters = PaymentFilters::fromRequest($request, Payment::SORTS);

        $payments = Payment::query()
            ->with([
                'invoice' => fn($q) => $q
                    ->select('id', 'invoice_number', 'total', 'currency', 'status')
                    ->withSum(
                        ['payments as amount_paid' => fn($p) => $p->where('status', 'completed')],
                        'amount',
                    ),
                'paymentMethod:id,code,name,icon,config',
            ])
            ->filtered($filters->toArray())
            ->paginate($filters->perPage)
            ->withQueryString()
            ->through(fn(Payment $p) => (new PaymentResource($p))->resolve());

        $invoices = Invoice::query()
            ->whereIn('status', ['issued', 'partially_paid'])
            ->withSum(
                ['payments as amount_paid' => fn($q) => $q->where('status', 'completed')],
                'amount',
            )
            ->orderByDesc('invoice_date')
            ->get()
            ->map(fn($invoice) => [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'total' => (float) $invoice->total,
                'amount_paid' => (float) ($invoice->amount_paid ?? 0),
                'amount_due' => max(0, (float) $invoice->total - (float) ($invoice->amount_paid ?? 0)),
                'status' => $invoice->status,
                'currency' => $invoice->currency,
            ]);

        $paymentMethods = PaymentMethod::query()
            ->active()
            ->orderBy('name')
            ->get(['id', 'code', 'name', 'icon', 'config']);

        return Inertia::render('landlord/payments/index', [
            'payments' => $payments,
            'filters' => $filters->toArray(),
            'invoices' => $invoices,
            'paymentMethods' => $paymentMethods,
        ]);
    }

    public function store(StorePaymentRequest $request): RedirectResponse
    {
        $this->payments->record($request->validated());

        return redirect()
            ->route('payments.index')
            ->with('success', 'Payment recorded successfully.');
    }

    public function show(Payment $payment): Response
    {
        $payment->load([
            'paymentMethod',
            'invoice' => fn($q) => $q
                ->select('id', 'invoice_number', 'tenant_id', 'total', 'currency', 'status')
                ->withSum(
                    ['payments as amount_paid' => fn($p) => $p->where('status', 'completed')],
                    'amount',
                )
                ->with('tenant:id,name'),
        ]);

        return Inertia::render('landlord/payments/show', [
            'payment' => new PaymentResource($payment),
        ]);
    }

    public function update(
        UpdatePaymentRequest $request,
        Payment $payment,
    ): RedirectResponse {
        $payment = $this->payments->update($payment, $request->validated());

        return redirect()
            ->route('payments.index')
            ->with('success', 'Payment recorded updated successfully.');
    }

    public function destroy(Payment $payment): JsonResponse
    {
        abort_unless(
            $payment->status === 'pending',
            422,
            'Only pending payments can be deleted.',
        );

        $payment->delete();

        return response()->json(null, 204);
    }

    public function complete(Payment $payment): JsonResponse
    {
        $this->authorize('complete', $payment);

        $payment = $this->payments->markCompleted($payment);

        return PaymentResource::make(
            $payment->load('invoice:id,invoice_number'),
        )->response();
    }

    public function fail(Payment $payment): JsonResponse
    {
        $this->authorize('fail', $payment);

        $payment = $this->payments->markFailed($payment);

        return PaymentResource::make(
            $payment->load('invoice:id,invoice_number'),
        )->response();
    }

    public function refund(Payment $payment): JsonResponse
    {
        $this->authorize('refund', $payment);

        $payment = $this->payments->refund($payment);

        return PaymentResource::make(
            $payment->load('invoice:id,invoice_number'),
        )->response();
    }
}