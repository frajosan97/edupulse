<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Http\Controllers\Controller;
use App\Models\ChartOfAccount;
use App\Services\Tenant\Finance\GeneralLedgerService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GeneralLedgerController extends Controller
{
    public function __construct(
        private readonly GeneralLedgerService $ledger,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewLedger', ChartOfAccount::class);

        $filters = $request->only(['search', 'account_type', 'from', 'to']);
        $filters['to'] = $filters['to'] ?? now()->toDateString();

        $summaries = $this->ledger->accountSummaries($filters);

        return Inertia::render('finance/ledger/index', [
            'summaries' => $summaries,
            'filters' => $filters,
            'account_types' => ChartOfAccount::TYPES,
            'can' => [
                'export' => $request->user()->can('exportLedger', ChartOfAccount::class),
            ],
        ]);
    }

    public function show(Request $request, ChartOfAccount $chartOfAccount): Response
    {
        $this->authorize('viewLedger', ChartOfAccount::class);

        $filters = $request->only(['from', 'to']);
        $filters['to'] = $filters['to'] ?? now()->toDateString();

        $result = $this->ledger->forAccount($chartOfAccount, $filters);

        return Inertia::render('finance/ledger/show', [
            'result' => $result,
            'filters' => $filters,
            'can' => [
                'export' => $request->user()->can('exportLedger', ChartOfAccount::class),
            ],
        ]);
    }
}