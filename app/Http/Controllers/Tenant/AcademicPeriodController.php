<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\AcademicPeriodFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreAcademicPeriodRequest;
use App\Http\Requests\Tenant\UpdateAcademicPeriodRequest;
use App\Http\Resources\Tenant\AcademicPeriodResource;
use App\Models\AcademicPeriod;
use App\Models\AcademicYear;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class AcademicPeriodController extends Controller
{
    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = AcademicPeriodFilters::fromRequest(
            $request,
            AcademicPeriod::SORTS
        );

        $query = AcademicPeriod::query()
            ->with('academicYear')
            ->filtered($filters->toArray())
            ->when(
                $filters->trashed === 'only',
                fn($query) => $query->onlyTrashed()
            )
            ->when(
                $filters->trashed === 'with',
                fn($query) => $query->withTrashed()
            );

        $academicPeriods = $query
            ->paginate($filters->per_page)
            ->withQueryString();

        $academicYears = AcademicYear::query()
            ->ordered()
            ->get(['id', 'name', 'code']);

        return Inertia::render('common/academic-periods', [
            'academicPeriods' => $academicPeriods->through(
                fn($academicPeriod) =>
                    (new AcademicPeriodResource($academicPeriod))->resolve()
            ),

            'academicYears' => $academicYears->map(fn($year) => [
                'id' => $year->id,
                'name' => $year->name,
                'code' => $year->code,
            ]),

            'filters' => $filters->toArray(),

            'can' => [
                'create' => $request->user()->can('create', AcademicPeriod::class),
                'update' => $request->user()->can('update', new AcademicPeriod()),
                'delete' => $request->user()->can('delete', new AcademicPeriod()),
                'restore' => $request->user()->can('restoreAny', AcademicPeriod::class),
                'forceDelete' => $request->user()->can('forceDeleteAny', AcademicPeriod::class),
            ],
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(
        StoreAcademicPeriodRequest $request
    ): RedirectResponse {
        $data = $request->validated();

        try {
            DB::transaction(function () use ($data): void {
                $academicYear = AcademicYear::query()
                    ->findOrFail($data['academic_year_id']);

                $data['code'] = $this->generateCode(
                    $academicYear,
                    (int) $data['sequence']
                );

                $data['status'] = $this->resolveStatus(
                    $data['start_date'],
                    $data['end_date']
                );

                AcademicPeriod::query()->create($data);
            });

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Academic period created successfully.'),
            ]);

            return redirect()->route('academic-periods.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create academic period.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Update
    |--------------------------------------------------------------------------
    */

    public function update(
        UpdateAcademicPeriodRequest $request,
        AcademicPeriod $academicPeriod
    ): RedirectResponse {
        $data = $request->validated();

        try {
            DB::transaction(function () use ($academicPeriod, $data): void {
                $academicYear = AcademicYear::query()
                    ->findOrFail($data['academic_year_id']);

                $data['code'] = $this->generateCode(
                    $academicYear,
                    (int) $data['sequence']
                );

                $data['status'] = $this->resolveStatus(
                    $data['start_date'],
                    $data['end_date']
                );

                $academicPeriod->update($data);
            });

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Academic period updated successfully.'),
            ]);

            return redirect()->route('academic-periods.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update academic period.'),
            ]);

            return back()->withInput();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(
        AcademicPeriod $academicPeriod
    ): RedirectResponse {
        $this->authorize('delete', $academicPeriod);

        try {
            $academicPeriod->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Academic period deleted successfully.'),
            ]);

            return redirect()->route('academic-periods.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete academic period.'),
            ]);

            return back();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Restore
    |--------------------------------------------------------------------------
    */

    public function restore(int $id): RedirectResponse
    {
        $academicPeriod = AcademicPeriod::withTrashed()->findOrFail($id);

        $this->authorize('restore', $academicPeriod);

        try {
            $academicPeriod->restore();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Academic period restored successfully.'),
            ]);

            return redirect()->route('academic-periods.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore academic period.'),
            ]);

            return back();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Force Delete
    |--------------------------------------------------------------------------
    */

    public function forceDestroy(int $id): RedirectResponse
    {
        $academicPeriod = AcademicPeriod::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $academicPeriod);

        try {
            DB::transaction(
                fn() => $academicPeriod->forceDelete()
            );

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Academic period permanently deleted.'),
            ]);

            return redirect()->route('academic-periods.index');
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete academic period.'),
            ]);

            return back();
        }
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    /**
     * Generate a period code from its academic year and sequence.
     */
    private function generateCode(
        AcademicYear $academicYear,
        int $sequence
    ): string {
        return "{$academicYear->code}-P{$sequence}";
    }

    /**
     * Determine period status from its date range.
     */
    private function resolveStatus(
        string $startDate,
        string $endDate
    ): string {
        $today = today();

        if ($today->lt($startDate)) {
            return 'upcoming';
        }

        if ($today->gt($endDate)) {
            return 'completed';
        }

        return 'active';
    }
}