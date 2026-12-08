<?php

declare(strict_types=1);

namespace App\Http\Controllers\Landlord;

use App\Data\Landlord\TenantFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Landlord\Tenant\StoreTenantRequest;
use App\Http\Requests\Landlord\Tenant\UpdateTenantRequest;
use App\Http\Resources\Landlord\Tenant\TenantResource;
use App\Models\Landlord\Tenant;
use App\Services\Landlord\TenantAgreementPdfService;
use App\Services\Landlord\TenantCatalogueService;
use App\Services\Landlord\TenantService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class TenantController extends Controller
{
    public function __construct(
        private readonly TenantService $tenants,
        private readonly TenantCatalogueService $catalogue,
    ) {
        $this->authorizeResource(Tenant::class, 'tenant');
    }

    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = TenantFilters::fromRequest(
            $request,
            Tenant::SORTS
        );

        $tenants = Tenant::query()
            ->withResourceRelations()
            ->filtered($filters->toArray())
            ->paginate($filters->perPage);

        return Inertia::render('landlord/tenants/index', [
            'tenants' => $tenants->through(
                fn($tenant) => (new TenantResource($tenant))->resolve()
            ),
            'filters' => $filters->toArray(),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Create
    |--------------------------------------------------------------------------
    */

    public function create(): Response
    {
        return Inertia::render(
            'landlord/tenants/create',
            $this->catalogue->forForm(),
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(StoreTenantRequest $request): RedirectResponse
    {
        $tenant = $this->tenants->create(
            $request->validated()
        );

        return to_route('tenants.show', $tenant)
            ->with('success', 'Tenant created successfully.');
    }

    /*
    |--------------------------------------------------------------------------
    | Show
    |--------------------------------------------------------------------------
    */

    public function show(Tenant $tenant): Response
    {
        $tenant->loadResourceRelations();

        return Inertia::render('landlord/tenants/show', [
            'tenant' => (new TenantResource($tenant))->resolve(),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Edit
    |--------------------------------------------------------------------------
    */

    public function edit(Tenant $tenant): Response
    {
        $tenant->loadResourceRelations();

        return Inertia::render('landlord/tenants/edit', [
            ...$this->catalogue->forForm(),
            'tenant' => (new TenantResource($tenant))->resolve(),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Update
    |--------------------------------------------------------------------------
    */

    public function update(
        UpdateTenantRequest $request,
        Tenant $tenant
    ): RedirectResponse {
        $this->tenants->update(
            $tenant,
            $request->validated()
        );

        return to_route('tenants.show', $tenant)
            ->with('success', 'Tenant updated successfully.');
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(Tenant $tenant): RedirectResponse
    {
        $this->tenants->delete($tenant);

        return to_route('tenants.index')
            ->with('success', 'Tenant deleted successfully.');
    }

    /*
    |--------------------------------------------------------------------------
    | JSON Data
    |--------------------------------------------------------------------------
    */

    public function data(Request $request): JsonResponse
    {
        $this->authorize('viewAny', Tenant::class);

        $filters = TenantFilters::fromRequest(
            $request,
            Tenant::SORTS
        );

        $tenants = Tenant::query()
            ->withResourceRelations()
            ->filtered($filters->toArray())
            ->paginate($filters->perPage);

        return response()->json(
            $tenants->through(
                fn($tenant) => (new TenantResource($tenant))->resolve()
            )
        );
    }

    /*
    |--------------------------------------------------------------------------
    | Lifecycle
    |--------------------------------------------------------------------------
    */

    public function activate(Tenant $tenant): RedirectResponse
    {
        $this->authorize('activate', $tenant);

        $this->tenants->activate($tenant);

        return back()->with('success', 'Tenant activated successfully.');
    }

    public function suspend(
        Tenant $tenant,
        Request $request
    ): RedirectResponse {
        $this->authorize('suspend', $tenant);

        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $this->tenants->suspend(
            $tenant,
            $validated['reason'] ?? null
        );

        return back()->with('success', 'Tenant suspended successfully.');
    }

    public function resume(Tenant $tenant): RedirectResponse
    {
        $this->authorize('resume', $tenant);

        $this->tenants->resume($tenant);

        return back()->with('success', 'Tenant resumed successfully.');
    }

    public function cancel(Tenant $tenant): RedirectResponse
    {
        $this->authorize('cancel', $tenant);

        $this->tenants->cancel($tenant);

        return back()->with('success', 'Tenant cancelled successfully.');
    }

    /*
    |--------------------------------------------------------------------------
    | Restore
    |--------------------------------------------------------------------------
    */

    public function restore(string $tenant): RedirectResponse
    {
        $model = Tenant::withTrashed()->findOrFail($tenant);

        $this->authorize('restore', $model);

        $this->tenants->restore($tenant);

        return back()->with('success', 'Tenant restored successfully.');
    }

    public function engagementAgreement(
        Tenant $tenant,
        TenantAgreementPdfService $pdfService
    ): BinaryFileResponse {
        $this->authorize('view', $tenant);

        $pdfPath = $pdfService->generate($tenant);

        abort_unless(is_file($pdfPath), 404, 'Document not found.');

        return response()->file($pdfPath, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="software-subscription-agreement.pdf"',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
