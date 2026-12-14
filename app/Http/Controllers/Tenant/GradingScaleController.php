<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreGradingScaleRequest;
use App\Http\Requests\Tenant\UpdateGradingScaleRequest;
use App\Models\GradingScale;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Throwable;

class GradingScaleController extends Controller
{
    public function store(StoreGradingScaleRequest $request): RedirectResponse
    {
        // Resolve the parent from the request (validated) — never trust
        // a raw `grading_system_id` from the body.
        $system = $request->gradingSystem();

        $data = $request->validated();
        // Overwrite with the canonical id — protects against tampering.
        $data['grading_system_id'] = $system->id;

        try {
            if (!isset($data['display_order'])) {
                $data['display_order'] = (int) GradingScale::query()
                    ->where('grading_system_id', $system->id)
                    ->max('display_order') + 1;
            }

            GradingScale::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading scale created successfully.'),
            ]);

            return $this->redirectAfterWrite($request);
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create grading scale: ' . $exception->getMessage()),
            ]);

            return back()->withInput();
        }
    }

    public function update(
        UpdateGradingScaleRequest $request,
        GradingScale $gradingScale,
    ): RedirectResponse {
        $this->authorize('update', $gradingScale);

        $data = $request->validated();
        // Defensive: never allow moving a scale between systems.
        unset($data['grading_system_id']);

        try {
            $gradingScale->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading scale updated successfully.'),
            ]);

            return $this->redirectAfterWrite($request, $gradingScale->grading_system_id);
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update grading scale.'),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(Request $request, GradingScale $gradingScale): RedirectResponse
    {
        $this->authorize('delete', $gradingScale);

        $systemId = $gradingScale->grading_system_id;

        try {
            $gradingScale->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading scale deleted successfully.'),
            ]);

            return $this->redirectAfterWrite($request, $systemId);
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete grading scale.'),
            ]);

            return back();
        }
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $gradingScale = GradingScale::withTrashed()->findOrFail($id);

        $this->authorize('restore', $gradingScale);

        try {
            $gradingScale->restore();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading scale restored successfully.'),
            ]);

            return $this->redirectAfterWrite($request, $gradingScale->grading_system_id);
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore grading scale.'),
            ]);

            return back();
        }
    }

    public function forceDestroy(Request $request, int $id): RedirectResponse
    {
        $gradingScale = GradingScale::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $gradingScale);

        $systemId = $gradingScale->grading_system_id;

        try {
            DB::transaction(fn() => $gradingScale->forceDelete());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading scale permanently deleted.'),
            ]);

            return $this->redirectAfterWrite($request, $systemId);
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete grading scale.'),
            ]);

            return back();
        }
    }
}