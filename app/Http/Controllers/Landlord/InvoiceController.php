<?php

declare(strict_types=1);

namespace App\Http\Controllers\Landlord;

use App\Data\Landlord\InvoiceFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Landlord\Invoice\StoreInvoiceRequest;
use App\Http\Requests\Landlord\Invoice\UpdateInvoiceRequest;
use App\Http\Resources\Landlord\Invoice\InvoiceResource;
use App\Models\Landlord\Invoice;
use App\Models\Landlord\Module;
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

    public function create(Request $request): Response
    {
        $this->authorize('create', Invoice::class);

        $defaultTenantId = $request->filled('tenant_id')
            ? (string) $request->query('tenant_id')
            : null;

        return Inertia::render('landlord/invoices/create', [
            'tenants' => $this->tenantOptions(),
            'modules' => $this->moduleOptions(),
            'defaultTenantId' => $defaultTenantId,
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

    public function edit(Invoice $invoice): Response
    {
        $this->authorize('update', $invoice);

        $invoice->load([
            'items.module',
            'tenant:id,name,email,phone,address',
        ]);

        return Inertia::render('landlord/invoices/edit', [
            'invoice' => (new InvoiceResource($invoice))->resolve(),
            'tenants' => $this->tenantOptions(),
            'modules' => $this->moduleOptions(),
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

    /* ---------------------------------------------------------------------- */
    /* Form option helpers                                                    */
    /* ---------------------------------------------------------------------- */

    /**
     * @return array<int, array{id:int,name:string,email:?string,phone:?string,address:?string}>
     */
    private function tenantOptions(): array
    {
        return Tenant::query()
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'phone', 'address'])
            ->map(fn($t) => [
                'id' => $t->id,
                'name' => $t->name,
                'email' => $t->email,
                'phone' => $t->phone,
                'address' => $t->address,
            ])
            ->all();
    }

    /**
     * @return array<int, array{id:int,name:string,base_price:?float}>
     */
    private function moduleOptions(): array
    {
        return Module::query()
            ->where('is_active', true)
            ->orderBy('order_number')
            ->orderBy('name')
            ->get(['id', 'name', 'base_price'])
            ->map(fn($m) => [
                'id' => $m->id,
                'name' => $m->name,
                'base_price' => $m->base_price !== null
                    ? (float) $m->base_price
                    : null,
            ])
            ->all();
    }
}