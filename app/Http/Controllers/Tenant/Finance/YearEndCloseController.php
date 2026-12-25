<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Http\Controllers\Controller;
use App\Models\ChartOfAccount;
use App\Services\Tenant\Finance\FinanceControlService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class YearEndCloseController extends Controller
{
    public function __construct(
        private readonly FinanceControlService $control,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('closePeriod', ChartOfAccount::class);

        return Inertia::render('finance/year-end-close/index', [
            'status' => $this->control->yearEndStatus(),
        ]);
    }
}