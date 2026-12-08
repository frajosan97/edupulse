<?php

declare(strict_types=1);

namespace App\Http\Controllers\Landlord;

use App\Data\Landlord\InvoiceFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Landlord\Invoice\StoreInvoiceRequest;
use App\Http\Requests\Landlord\Invoice\UpdateInvoiceRequest;
use App\Http\Resources\Landlord\Invoice\InvoiceResource;
use App\Models\Landlord\Invoice;
use App\Models\Landlord\Tenant;
use App\Services\Landlord\InvoiceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class InvoiceController extends Controller
{
    public function __construct(
        private readonly InvoiceService $invoices,
    ) {
        $this->authorizeResource(Invoice::class, 'invoice');
    }

    public function index(Request $request): Response
    {
        $filters = InvoiceFilters::fromRequest($request, Invoice::SORTS);

        $invoices = Invoice::query()
            ->with(['tenant:id,name,email'])
            ->withSum([
                'payments as amount_paid' => fn($query) =>
                    $query->where('status', 'completed'),
            ], 'amount')
            ->filtered($filters->toArray())
            ->paginate($filters->perPage)
            ->withQueryString();

        return Inertia::render('landlord/invoices/index', [
            'invoices' => InvoiceResource::collection($invoices),
            'filters' => $filters->toArray(),
        ]);
    }

    public function store(StoreInvoiceRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $tenant = Tenant::findOrFail($validated['tenant_id']);

        $invoice = $this->invoices->createForTenant($tenant, $validated);

        return response()->json(
            (new InvoiceResource($invoice->load('tenant:id,name')))->resolve(),
            201,
        );
    }

    public function show(Invoice $invoice): Response
    {
        $invoice->load([
            'items.module',
            'payments.paymentMethod',
            'tenant:id,name',
        ]);

        return Inertia::render('landlord/invoices/show', [
            'invoice' => (new InvoiceResource($invoice))->resolve(),
        ]);
    }

    public function update(
        UpdateInvoiceRequest $request,
        Invoice $invoice,
    ): JsonResponse {
        $invoice = $this->invoices->update($invoice, $request->validated());

        return response()->json(
            (new InvoiceResource($invoice->load('tenant:id,name')))->resolve(),
        );
    }

    public function destroy(Invoice $invoice): JsonResponse
    {
        abort_unless(
            $invoice->status === 'draft',
            422,
            'Only draft invoices can be deleted.',
        );

        $invoice->delete();

        return response()->json(null, 204);
    }

    public function issue(Invoice $invoice): JsonResponse
    {
        $this->authorize('issue', $invoice);

        $invoice = $this->invoices->issue($invoice);

        return response()->json(
            (new InvoiceResource($invoice->load('tenant:id,name')))->resolve(),
        );
    }

    public function cancel(Invoice $invoice): JsonResponse
    {
        $this->authorize('cancel', $invoice);

        $invoice = $this->invoices->cancel($invoice);

        return response()->json(
            (new InvoiceResource($invoice->load('tenant:id,name')))->resolve(),
        );
    }
}