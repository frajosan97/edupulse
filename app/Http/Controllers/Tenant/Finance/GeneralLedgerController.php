<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\GeneralLedgerFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\GeneralLedgerShowRequest;
use App\Http\Resources\Tenant\Finance\GeneralLedgerAccountResource;
use App\Http\Resources\Tenant\Finance\GeneralLedgerAccountSummaryResource;
use App\Http\Resources\Tenant\Finance\GeneralLedgerEntryResource;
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

        $filters = GeneralLedgerFilters::fromRequest($request);
        $summaries = $this->ledger->accountSummaries($filters->toFilterArray());

        return Inertia::render('finance/ledger/index', [
            'summaries' => GeneralLedgerAccountSummaryResource::collection($summaries)->resolve(),
            'filters' => $filters->toQueryParams(),
            'account_types' => ChartOfAccount::TYPES,
            'can' => [
                'export' => $request->user()->can('exportLedger', ChartOfAccount::class),
            ],
        ]);
    }

    public function show(GeneralLedgerShowRequest $request, ChartOfAccount $chartOfAccount): Response
    {
        $filters = $request->only(['from', 'to']);
        $filters['to'] = $filters['to'] ?? now()->toDateString();

        $result = $this->ledger->forAccount($chartOfAccount, $filters);

        return Inertia::render('finance/ledger/show', [
            'result' => [
                'account' => (new GeneralLedgerAccountResource($result['account']))->resolve(),
                'opening_balance' => (float) $result['opening_balance'],
                'closing_balance' => (float) $result['closing_balance'],
                'entries' => GeneralLedgerEntryResource::collection($result['entries'])->resolve(),
            ],
            'filters' => $filters,
            'can' => [
                'export' => $request->user()->can('exportLedger', ChartOfAccount::class),
            ],
        ]);
    }
}