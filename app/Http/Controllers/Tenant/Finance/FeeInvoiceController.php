<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\FeeInvoiceFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\BulkFeeInvoiceRequest;
use App\Http\Requests\Tenant\Finance\GenerateFeeInvoicesRequest;
use App\Http\Requests\Tenant\Finance\StoreFeeInvoiceRequest;
use App\Http\Requests\Tenant\Finance\UpdateFeeInvoiceRequest;
use App\Http\Resources\Tenant\Finance\FeeInvoiceResource;
use App\Models\FeeInvoice;
use App\Services\Tenant\Finance\FeeInvoiceService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;
use Throwable;

class FeeInvoiceController extends Controller
{
    public function __construct(
        private readonly FeeInvoiceService $invoices,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', FeeInvoice::class);

        $filters = FeeInvoiceFilters::fromRequest($request);
        $paginator = $this->invoices->paginate($filters);
        $user = $request->user();

        return Inertia::render('finance/fee-invoices/index', [
            'invoices' => [
                'data' => FeeInvoiceResource::collection($paginator->items())->resolve(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'filters' => $filters->toQueryParams(),
            'options' => $this->invoices->formOptions(),
            'can' => [
                'create' => $user->can('create', FeeInvoice::class),
            ],
            'abilities' => collect($paginator->items())
                ->mapWithKeys(fn(FeeInvoice $i): array => [
                    $i->id => [
                        'update' => $i->status === 'draft' && $user->can('update', $i),
                        'delete' => $i->status === 'draft' && $user->can('delete', $i),
                        'issue' => $i->status === 'draft' && $user->can('issue', $i),
                        'cancel' => in_array($i->status, ['draft', 'issued', 'partially_paid'], true)
                            && (float) $i->amount_paid === 0.0
                            && $user->can('cancel', $i),
                    ],
                ])
                ->all(),
            'generation_result' => $request->session()->get('generation_result'),
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', FeeInvoice::class);

        return Inertia::render('finance/fee-invoices/create', [
            'options' => $this->invoices->formOptions(),
        ]);
    }

    public function store(StoreFeeInvoiceRequest $request): RedirectResponse
    {
        try {
            $invoice = $this->invoices->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Invoice created successfully.'),
            ]);

            return redirect()->route('fee-invoices.show', $invoice);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function show(Request $request, FeeInvoice $feeInvoice): Response
    {
        $this->authorize('view', $feeInvoice);

        $invoice = $this->invoices->loadForShow($feeInvoice);
        $user = $request->user();

        return Inertia::render('finance/fee-invoices/show', [
            'invoice' => (new FeeInvoiceResource($invoice))->resolve(),
            'options' => $this->invoices->formOptions(),
            'can' => [
                'update' => $invoice->status === 'draft' && $user->can('update', $invoice),
                'delete' => $invoice->status === 'draft' && $user->can('delete', $invoice),
                'issue' => $invoice->status === 'draft' && $user->can('issue', $invoice),
                'cancel' => in_array($invoice->status, ['draft', 'issued', 'partially_paid'], true)
                    && (float) $invoice->amount_paid === 0.0
                    && $user->can('cancel', $invoice),
            ],
        ]);
    }

    public function edit(FeeInvoice $feeInvoice): Response|RedirectResponse
    {
        $this->authorize('update', $feeInvoice);

        if ($feeInvoice->status !== 'draft') {
            return redirect()->route('fee-invoices.show', $feeInvoice);
        }

        $invoice = $this->invoices->loadForEdit($feeInvoice);

        return Inertia::render('finance/fee-invoices/edit', [
            'invoice' => (new FeeInvoiceResource($invoice))->resolve(),
            'options' => $this->invoices->formOptions(),
        ]);
    }

    public function update(UpdateFeeInvoiceRequest $request, FeeInvoice $feeInvoice): RedirectResponse
    {
        try {
            $this->invoices->update($feeInvoice, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Invoice updated successfully.'),
            ]);

            return redirect()->route('fee-invoices.show', $feeInvoice);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(FeeInvoice $feeInvoice): RedirectResponse
    {
        $this->authorize('delete', $feeInvoice);

        try {
            $this->invoices->delete($feeInvoice);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Invoice deleted successfully.'),
            ]);

            return redirect()->route('fee-invoices.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function issue(FeeInvoice $feeInvoice): RedirectResponse
    {
        $this->authorize('issue', $feeInvoice);

        try {
            $this->invoices->issue($feeInvoice);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Invoice issued successfully.'),
            ]);

            return redirect()->route('fee-invoices.show', $feeInvoice);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function cancel(FeeInvoice $feeInvoice): RedirectResponse
    {
        $this->authorize('cancel', $feeInvoice);

        try {
            $this->invoices->cancel($feeInvoice);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Invoice cancelled successfully.'),
            ]);

            return redirect()->route('fee-invoices.show', $feeInvoice);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function recalculate(FeeInvoice $feeInvoice): RedirectResponse
    {
        $this->authorize('update', $feeInvoice);

        try {
            $this->invoices->recalculate($feeInvoice);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Invoice recalculated successfully.'),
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

    public function pdf(FeeInvoice $feeInvoice): SymfonyResponse
    {
        $this->authorize('view', $feeInvoice);

        $invoice = $this->invoices->loadForPdf($feeInvoice);

        // Plug your PDF generator here.
        abort(501, 'PDF export not implemented yet.');
    }

    /* ────────────────────────────────────────────────────────────────────
     | Generation
     | ──────────────────────────────────────────────────────────────────── */

    public function generateForm(): Response
    {
        $this->authorize('create', FeeInvoice::class);

        return Inertia::render('finance/fee-invoices/generate', [
            'options' => $this->invoices->generateFormOptions(),
        ]);
    }

    public function generate(GenerateFeeInvoicesRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        $scope = match ($validated['mode']) {
            'student' => ['student_ids' => $validated['student_ids'] ?? []],
            'programme' => ['programme_ids' => $validated['programme_ids'] ?? []],
            'class' => ['class_ids' => $validated['class_ids'] ?? []],
            default => [],
        };

        $scope += [
            'academic_year_id' => $validated['academic_year_id'] ?? null,
            'academic_period_id' => $validated['academic_period_id'] ?? null,
            'invoice_date' => $validated['invoice_date'] ?? null,
            'due_date' => $validated['due_date'] ?? null,
            'notes' => $validated['notes'] ?? null,
        ];

        try {
            $result = $this->invoices->generateForStudents($scope);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __(':count invoice(s) generated.', ['count' => count($result['created'])]),
            ]);

            return redirect()
                ->route('fee-invoices.index')
                ->with('generation_result', $result);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function bulkIssue(BulkFeeInvoiceRequest $request): RedirectResponse
    {
        try {
            $result = $this->invoices->bulkIssue($request->validated('ids'));

            $count = count($result['issued']);
            $failed = count($result['failed']);

            Inertia::flash('toast', [
                'type' => $failed === 0 ? 'success' : 'warning',
                'message' => $failed === 0
                    ? __(':count invoice(s) issued.', ['count' => $count])
                    : __(':count issued, :failed failed.', ['count' => $count, 'failed' => $failed]),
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

    public function bulkCancel(BulkFeeInvoiceRequest $request): RedirectResponse
    {
        try {
            $result = $this->invoices->bulkCancel($request->validated('ids'));

            $count = count($result['cancelled']);
            $failed = count($result['failed']);

            Inertia::flash('toast', [
                'type' => $failed === 0 ? 'success' : 'warning',
                'message' => $failed === 0
                    ? __(':count invoice(s) cancelled.', ['count' => $count])
                    : __(':count cancelled, :failed failed.', ['count' => $count, 'failed' => $failed]),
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

    public function bulkDestroy(BulkFeeInvoiceRequest $request): RedirectResponse
    {
        try {
            $result = $this->invoices->bulkDelete($request->validated('ids'));

            $count = count($result['deleted']);
            $failed = count($result['failed']);

            Inertia::flash('toast', [
                'type' => $failed === 0 ? 'success' : 'warning',
                'message' => $failed === 0
                    ? __(':count invoice(s) deleted.', ['count' => $count])
                    : __(':count deleted, :failed failed.', ['count' => $count, 'failed' => $failed]),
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