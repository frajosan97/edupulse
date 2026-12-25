<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Http\Controllers\Controller;
use App\Models\ChartOfAccount;
use App\Services\Tenant\Finance\AuditTrailService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Activitylog\Models\Activity;

class AuditTrailController extends Controller
{
    public function __construct(
        private readonly AuditTrailService $audit,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAuditTrail', ChartOfAccount::class);

        $filters = $request->only([
            'search',
            'event',
            'subject_type',
            'causer_id',
            'from',
            'to',
            'log_name',
        ]);

        return Inertia::render('finance/audit-trail/index', [
            'logs' => $this->audit->paginate($filters),
            'filters' => $filters,
            'events' => $this->audit->events(),
            'subject_types' => $this->audit->subjectTypes(),
            'causers' => $this->audit->causers(),
        ]);
    }

    public function show(Activity $activity): Response
    {
        $this->authorize('viewAuditTrail', ChartOfAccount::class);

        $activity->load(['causer', 'subject']);

        return Inertia::render('finance/audit-trail/show', [
            'activity' => $this->audit->detail($activity),
        ]);
    }
}