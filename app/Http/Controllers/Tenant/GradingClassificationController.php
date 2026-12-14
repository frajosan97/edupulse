<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreGradingClassificationRequest;
use App\Http\Requests\Tenant\UpdateGradingClassificationRequest;
use App\Models\GradingClassification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Throwable;

class GradingClassificationController extends Controller
{
    public function store(StoreGradingClassificationRequest $request): RedirectResponse
    {
        $system = $request->gradingSystem();

        $data = $request->validated();
        $data['grading_system_id'] = $system->id;

        try {
            if (!isset($data['display_order'])) {
                $data['display_order'] = (int) GradingClassification::query()
                    ->where('grading_system_id', $system->id)
                    ->max('display_order') + 1;
            }

            GradingClassification::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading classification created successfully.'),
            ]);

            return $this->redirectAfterWrite($request);
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create grading classification: ' . $exception->getMessage()),
            ]);

            return back()->withInput();
        }
    }

    public function update(
        UpdateGradingClassificationRequest $request,
        GradingClassification $gradingClassification,
    ): RedirectResponse {
        $this->authorize('update', $gradingClassification);

        $data = $request->validated();
        unset($data['grading_system_id']);

        try {
            $gradingClassification->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading classification updated successfully.'),
            ]);

            return $this->redirectAfterWrite(
                $request,
                $gradingClassification->grading_system_id
            );
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update grading classification.'),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(Request $request, GradingClassification $gradingClassification): RedirectResponse
    {
        $this->authorize('delete', $gradingClassification);

        $systemId = $gradingClassification->grading_system_id;

        try {
            $gradingClassification->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading classification deleted successfully.'),
            ]);

            return $this->redirectAfterWrite($request, $systemId);
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete grading classification.'),
            ]);

            return back();
        }
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $gradingClassification = GradingClassification::withTrashed()->findOrFail($id);

        $this->authorize('restore', $gradingClassification);

        try {
            $gradingClassification->restore();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading classification restored successfully.'),
            ]);

            return $this->redirectAfterWrite(
                $request,
                $gradingClassification->grading_system_id
            );
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to restore grading classification.'),
            ]);

            return back();
        }
    }

    public function forceDestroy(Request $request, int $id): RedirectResponse
    {
        $gradingClassification = GradingClassification::withTrashed()->findOrFail($id);

        $this->authorize('forceDelete', $gradingClassification);

        $systemId = $gradingClassification->grading_system_id;

        try {
            DB::transaction(fn() => $gradingClassification->forceDelete());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Grading classification permanently deleted.'),
            ]);

            return $this->redirectAfterWrite($request, $systemId);
        } catch (Throwable $exception) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to permanently delete grading classification.'),
            ]);

            return back();
        }
    }
}