<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Http\Controllers\Controller;
use App\Models\ChartOfAccount;
use App\Services\Tenant\Finance\TrialBalanceService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TrialBalanceController extends Controller
{
    public function __construct(
        private readonly TrialBalanceService $trialBalance,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewTrialBalance', ChartOfAccount::class);

        $filters = $request->only(['as_of']);
        $result = $this->trialBalance->generate($filters);

        return Inertia::render('finance/trial-balance/index', [
            'result' => $result,
            'filters' => $filters,
            'can' => [
                'export' => $request->user()->can('exportTrialBalance', ChartOfAccount::class),
            ],
        ]);
    }
}