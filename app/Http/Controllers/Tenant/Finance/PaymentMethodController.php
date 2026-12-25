<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\StorePaymentMethodRequest;
use App\Http\Requests\Tenant\Finance\UpdatePaymentMethodRequest;
use App\Models\PaymentMethod;
use App\Services\Tenant\Finance\PaymentMethodService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class PaymentMethodController extends Controller
{
    public function __construct(
        private readonly PaymentMethodService $methods,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', PaymentMethod::class);

        $filters = $request->only(['search', 'type', 'is_active']);
        $perPage = min(max((int) $request->input('per_page', 25), 1), 100);

        $methods = $this->methods->paginate($filters, $perPage);
        $user = $request->user();

        return Inertia::render('finance/payment-methods/index', [
            'methods' => $methods,
            'filters' => array_merge($filters, ['per_page' => $perPage]),
            'options' => $this->methods->formOptions(),
            'can' => [
                'create' => $user->can('create', PaymentMethod::class),
            ],
            'abilities' => collect($methods->items())
                ->mapWithKeys(fn(PaymentMethod $m) => [
                    $m->id => [
                        'update' => $user->can('update', $m),
                        'delete' => $user->can('delete', $m),
                    ],
                ])
                ->all(),
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', PaymentMethod::class);

        return Inertia::render('finance/payment-methods/create', [
            'options' => $this->methods->formOptions(),
        ]);
    }

    public function store(StorePaymentMethodRequest $request): RedirectResponse
    {
        try {
            $method = $this->methods->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Payment method ":name" created.', ['name' => $method->name]),
            ]);

            return redirect()->route('payment-methods.index');
        } catch (Throwable $e) {
            report($e);
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $e->getMessage(),
            ]);
            return back()->withInput();
        }
    }

    public function edit(PaymentMethod $paymentMethod): Response
    {
        $this->authorize('update', $paymentMethod);

        $schema = $this->methods->formOptions();

        // Map of key => value for NON-sensitive credential keys only.
        // Sensitive keys are never echoed back to the browser; the admin
        // re-enters them to change them (blank = keep existing).
        $typeKeys = collect($schema['types'])
            ->firstWhere('value', $paymentMethod->type)['keys'] ?? [];

        $credentials = $paymentMethod->credentials
            ->mapWithKeys(fn($c) => [$c->key => $c->value])
            ->filter(fn($value, $key) => !($typeKeys[$key]['sensitive'] ?? false))
            ->all();

        return Inertia::render('finance/payment-methods/edit', [
            'method' => $paymentMethod->load('credentials'),
            'options' => $schema,
            'credentials' => $credentials,
        ]);
    }

    public function update(UpdatePaymentMethodRequest $request, PaymentMethod $paymentMethod): RedirectResponse
    {
        try {
            $method = $this->methods->update($paymentMethod, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Payment method ":name" updated.', ['name' => $method->name]),
            ]);

            return redirect()->route('payment-methods.index');
        } catch (Throwable $e) {
            report($e);
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $e->getMessage(),
            ]);
            return back()->withInput();
        }
    }

    public function toggle(PaymentMethod $paymentMethod): RedirectResponse
    {
        $this->authorize('update', $paymentMethod);

        $method = $this->methods->toggle($paymentMethod);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __(
                'Payment method ":name" :state.',
                [
                    'name' => $method->name,
                    'state' => $method->is_active ? 'activated' : 'deactivated',
                ]
            ),
        ]);

        return back();
    }

    public function destroy(PaymentMethod $paymentMethod): RedirectResponse
    {
        $this->authorize('delete', $paymentMethod);

        try {
            $this->methods->delete($paymentMethod);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Payment method deleted.'),
            ]);

            return redirect()->route('payment-methods.index');
        } catch (Throwable $e) {
            report($e);
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $e->getMessage(),
            ]);
            return back();
        }
    }
}