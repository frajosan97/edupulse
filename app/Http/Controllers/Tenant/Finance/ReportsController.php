<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Http\Controllers\Controller;
use App\Models\ChartOfAccount;
use App\Services\Tenant\Finance\ReportsService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReportsController extends Controller
{
    public function __construct(
        private readonly ReportsService $reports,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewReports', ChartOfAccount::class);

        $filters = $request->only(['from', 'to']);

        return Inertia::render('finance/reports/index', [
            'summary' => $this->reports->summary($filters),
            'filters' => $filters,
            'can' => [
                'export' => $request->user()->can('exportReports', ChartOfAccount::class),
            ],
        ]);
    }
}