<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\StudentCreditFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\ApplyStudentCreditRequest;
use App\Http\Requests\Tenant\Finance\StoreStudentCreditRequest;
use App\Http\Resources\Tenant\Finance\StudentCreditResource;
use App\Models\StudentCredit;
use App\Services\Tenant\Finance\StudentCreditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class StudentCreditController extends Controller
{
    public function __construct(
        private readonly StudentCreditService $credits,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', StudentCredit::class);

        $filters = StudentCreditFilters::fromRequest($request);
        $paginator = $this->credits->paginate($filters);
        $user = $request->user();

        return Inertia::render('finance/student-credits/index', [
            'credits' => [
                'data' => StudentCreditResource::collection($paginator->items())->resolve(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'filters' => $filters->toQueryParams(),
            'options' => $this->credits->formOptions(),
            'can' => [
                'create' => $user->can('create', StudentCredit::class),
            ],
            'abilities' => collect($paginator->items())
                ->mapWithKeys(fn(StudentCredit $c): array => [
                    $c->id => [
                        'apply' => (float) $c->balance > 0
                            && $c->status !== 'cancelled'
                            && $user->can('apply', $c),
                        'cancel' => (float) $c->amount_used === 0.0
                            && (float) $c->amount_refunded === 0.0
                            && $c->status !== 'cancelled'
                            && $user->can('cancel', $c),
                        'delete' => (float) $c->amount_used === 0.0
                            && (float) $c->amount_refunded === 0.0
                            && $user->can('delete', $c),
                    ],
                ])
                ->all(),
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', StudentCredit::class);

        return Inertia::render('finance/student-credits/create', [
            'options' => $this->credits->formOptions(),
        ]);
    }

    public function store(StoreStudentCreditRequest $request): RedirectResponse
    {
        try {
            $credit = $this->credits->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Credit :number created.', ['number' => $credit->credit_number]),
            ]);

            return redirect()->route('student-credits.show', $credit);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function show(Request $request, StudentCredit $studentCredit): Response
    {
        $this->authorize('view', $studentCredit);

        $credit = $this->credits->loadForShow($studentCredit);
        $user = $request->user();

        return Inertia::render('finance/student-credits/show', [
            'credit' => (new StudentCreditResource($credit))->resolve(),
            'open_invoices' => $this->credits->openInvoicesFor($credit),
            'can' => [
                'apply' => (float) $credit->balance > 0
                    && $credit->status !== 'cancelled'
                    && $user->can('apply', $credit),
                'cancel' => (float) $credit->amount_used === 0.0
                    && (float) $credit->amount_refunded === 0.0
                    && $credit->status !== 'cancelled'
                    && $user->can('cancel', $credit),
                'delete' => (float) $credit->amount_used === 0.0
                    && (float) $credit->amount_refunded === 0.0
                    && $user->can('delete', $credit),
            ],
        ]);
    }

    public function apply(ApplyStudentCreditRequest $request, StudentCredit $studentCredit): RedirectResponse
    {
        try {
            $this->credits->apply($studentCredit, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Credit applied successfully.'),
            ]);

            return redirect()->route('student-credits.show', $studentCredit);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function cancel(StudentCredit $studentCredit): RedirectResponse
    {
        $this->authorize('cancel', $studentCredit);

        try {
            $this->credits->cancel($studentCredit);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Credit cancelled.'),
            ]);

            return redirect()->route('student-credits.show', $studentCredit);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function destroy(StudentCredit $studentCredit): RedirectResponse
    {
        $this->authorize('delete', $studentCredit);

        try {
            $this->credits->delete($studentCredit);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Credit deleted.'),
            ]);

            return redirect()->route('student-credits.index');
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