<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant;

use App\Data\Tenant\StreamFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\StoreStreamRequest;
use App\Http\Requests\Tenant\UpdateStreamRequest;
use App\Http\Resources\Tenant\StreamResource;
use App\Models\Stream;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class StreamController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Stream::class);

        $filters = StreamFilters::fromRequest($request, Stream::SORTS);

        $query = Stream::query()
            ->withCount(['classes', 'classStreams'])
            ->filtered($filters->toArray());

        $streams = $query
            ->paginate($filters->perPage)
            ->withQueryString();

        return Inertia::render('primary_secondary/streams', [
            'streams' => $streams->through(
                fn($stream) => (new StreamResource($stream))->resolve()
            ),
            'filters' => $filters->toArray(),
            'can' => [
                'create' => $request->user()->can('create', Stream::class),
                'update' => $request->user()->can('update', new Stream()),
                'delete' => $request->user()->can('delete', new Stream()),
            ],
        ]);
    }

    public function store(StoreStreamRequest $request): RedirectResponse
    {
        $data = $request->validated();

        try {
            Stream::query()->create($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Stream created successfully.'),
            ]);

            return redirect()->route('streams.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to create stream.'),
            ]);

            return back()->withInput();
        }
    }

    public function update(
        UpdateStreamRequest $request,
        Stream $stream,
    ): RedirectResponse {
        $this->authorize('update', $stream);

        $data = $request->validated();

        try {
            $stream->update($data);

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Stream updated successfully.'),
            ]);

            return redirect()->route('streams.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to update stream.'),
            ]);

            return back()->withInput();
        }
    }

    public function destroy(Stream $stream): RedirectResponse
    {
        $this->authorize('delete', $stream);

        try {
            $stream->delete();

            Inertia::flash('toast', [
                'type' => 'success',
                'message' => __('Stream deleted successfully.'),
            ]);

            return redirect()->route('streams.index');
        } catch (Throwable $exception) {
            report($exception);

            Inertia::flash('toast', [
                'type' => 'error',
                'message' => __('Failed to delete stream.'),
            ]);

            return back();
        }
    }
}