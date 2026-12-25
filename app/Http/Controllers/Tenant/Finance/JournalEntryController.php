<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Finance;

use App\Data\Tenant\Finance\JournalEntryFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Finance\StoreJournalEntryRequest;
use App\Http\Requests\Tenant\Finance\UpdateJournalEntryRequest;
use App\Http\Resources\Tenant\Finance\JournalEntryResource;
use App\Models\JournalEntry;
use App\Services\Tenant\Finance\JournalEntryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class JournalEntryController extends Controller
{
    public function __construct(
        private readonly JournalEntryService $entries,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', JournalEntry::class);

        $filters = JournalEntryFilters::fromRequest($request);
        $paginator = $this->entries->paginate($filters);
        $user = $request->user();

        return Inertia::render('finance/journal-entries/index', [
            'entries' => [
                'data' => JournalEntryResource::collection($paginator->items())->resolve(),
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'from' => $paginator->firstItem(),
                'to' => $paginator->lastItem(),
            ],
            'filters' => $filters->toQueryParams(),
            'options' => $this->entries->formOptions(),
            'can' => [
                'create' => $user->can('create', JournalEntry::class),
            ],
            'abilities' => collect($paginator->items())
                ->mapWithKeys(fn(JournalEntry $entry): array => [
                    $entry->id => [
                        'update' => $entry->status === 'draft' && $user->can('update', $entry),
                        'delete' => $entry->status === 'draft' && $user->can('delete', $entry),
                        'post' => $entry->status === 'draft' && $user->can('post', $entry),
                        'reverse' => $entry->status === 'posted' && $user->can('reverse', $entry),
                    ],
                ])
                ->all(),
        ]);
    }

    public function create(): Response
    {
        $this->authorize('create', JournalEntry::class);

        return Inertia::render('finance/journal-entries/create', [
            'options' => $this->entries->formOptions(),
        ]);
    }

    public function store(StoreJournalEntryRequest $request): RedirectResponse
    {
        try {
            $entry = $this->entries->create($request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Journal entry created successfully.'),
            ]);

            return redirect()->route('journal-entries.show', $entry);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function show(Request $request, JournalEntry $journalEntry): Response
    {
        $this->authorize('view', $journalEntry);

        $entry = $this->entries->loadForShow($journalEntry);
        $user = $request->user();

        return Inertia::render('finance/journal-entries/show', [
            'entry' => (new JournalEntryResource($entry))->resolve(),
            'can' => [
                'update' => $entry->status === 'draft' && $user->can('update', $entry),
                'delete' => $entry->status === 'draft' && $user->can('delete', $entry),
                'post' => $entry->status === 'draft' && $user->can('post', $entry),
                'reverse' => $entry->status === 'posted' && $user->can('reverse', $entry),
            ],
        ]);
    }

    public function edit(JournalEntry $journalEntry): Response|RedirectResponse
    {
        $this->authorize('update', $journalEntry);

        if ($journalEntry->status !== 'draft') {
            return redirect()->route('journal-entries.show', $journalEntry);
        }

        $entry = $this->entries->loadForEdit($journalEntry);

        return Inertia::render('finance/journal-entries/edit', [
            'entry' => (new JournalEntryResource($entry))->resolve(),
            'options' => $this->entries->formOptions(),
        ]);
    }

    public function update(UpdateJournalEntryRequest $request, JournalEntry $journalEntry): RedirectResponse
    {
        try {
            $this->entries->update($journalEntry, $request->validated());

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Journal entry updated successfully.'),
            ]);

            return redirect()->route('journal-entries.show', $journalEntry);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(JournalEntry $journalEntry): RedirectResponse
    {
        $this->authorize('delete', $journalEntry);

        try {
            $this->entries->delete($journalEntry);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Journal entry deleted successfully.'),
            ]);

            return redirect()->route('journal-entries.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function post(JournalEntry $journalEntry): RedirectResponse
    {
        $this->authorize('post', $journalEntry);

        try {
            $this->entries->post($journalEntry);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Journal entry posted successfully.'),
            ]);

            return redirect()->route('journal-entries.show', $journalEntry);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function reverse(JournalEntry $journalEntry): RedirectResponse
    {
        $this->authorize('reverse', $journalEntry);

        try {
            $reversal = $this->entries->reverse($journalEntry);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Journal entry reversed successfully.'),
            ]);

            return redirect()->route('journal-entries.show', $reversal);
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => $exception->getMessage(),
            ]);

            return back();
        }
    }

    public function summary(JournalEntry $journalEntry): JsonResponse
    {
        $this->authorize('view', $journalEntry);

        return response()->json([
            'entry_id' => $journalEntry->id,
            'entry_number' => $journalEntry->entry_number,
            'status' => $journalEntry->status,
            'totals' => $this->entries->totals($journalEntry),
        ]);
    }
}