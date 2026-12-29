<?php

declare(strict_types=1);

namespace App\Services\Tenant;

use App\Data\Tenant\SubjectFilters;
use App\Models\Curriculum;
use App\Models\Department;
use App\Models\GradingSystem;
use App\Models\Pathway;
use App\Models\Subject;
use App\Support\ReportContext;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Spatie\LaravelPdf\Facades\Pdf;
use Spatie\LaravelPdf\PdfBuilder;

class SubjectService
{
    public const MAX_EXPORT_ROWS = 5000;

    private const PDF_LIST_VIEW = 'reports.tenant.subject-list';

    public function baseQuery(SubjectFilters $filters): Builder
    {
        /** @var Builder $query */
        $query = Subject::query()
            ->with([
                'department:id,name,code',
                'curriculum:id,name,code',
                'pathway:id,name,code',
                'gradingSystem:id,name,code,type',
            ])
            ->filtered($filters->toArray())
            ->when($filters->trashed === 'only', fn($q) => $q->onlyTrashed())
            ->when($filters->trashed === 'with', fn($q) => $q->withTrashed());

        return $query;
    }

    public function paginate(SubjectFilters $filters): LengthAwarePaginator
    {
        return $this->baseQuery($filters)
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    public function exportQuery(SubjectFilters $filters): Builder
    {
        return $this->baseQuery($filters)->limit(self::MAX_EXPORT_ROWS);
    }

    public function exportCollection(SubjectFilters $filters): Collection
    {
        return $this->exportQuery($filters)->get();
    }

    /* ────────────────────────────────────────────────────────────────────
     | Lookup options
     | ──────────────────────────────────────────────────────────────────── */

    public function departments(): array
    {
        return Department::query()
            ->active()
            ->ordered()
            ->get(['id', 'name', 'code'])
            ->map(fn($d): array => [
                'value' => $d->id,
                'label' => $d->code ? "{$d->name} ({$d->code})" : $d->name,
            ])
            ->values()
            ->all();
    }

    public function curricula(): array
    {
        return Curriculum::query()
            ->orderBy('name')
            ->get(['id', 'name', 'code'])
            ->map(fn($c): array => [
                'id' => $c->id,
                'name' => $c->name,
                'code' => $c->code,
            ])
            ->values()
            ->all();
    }

    public function pathways(): array
    {
        return Pathway::query()
            ->orderBy('name')
            ->get(['id', 'name', 'code'])
            ->map(fn($p): array => [
                'id' => $p->id,
                'name' => $p->name,
                'code' => $p->code,
            ])
            ->values()
            ->all();
    }

    public function gradingSystems(): array
    {
        return GradingSystem::query()
            ->active()
            ->orderBy('name')
            ->get(['id', 'name', 'code', 'type'])
            ->map(fn($g): array => [
                'id' => $g->id,
                'name' => $g->name,
                'code' => $g->code,
                'type' => $g->type,
            ])
            ->values()
            ->all();
    }

    /* ────────────────────────────────────────────────────────────────────
     | PDF Rendering (Spatie laravel-pdf + Cloudflare driver)
     | ──────────────────────────────────────────────────────────────────── */

    public function renderListPdf(SubjectFilters $filters): PdfBuilder
    {
        $filename = 'subject-list-' . now()->format('Y-m-d-His') . '.pdf';

        return Pdf::view(
            self::PDF_LIST_VIEW,
            ReportContext::make([
                'subjects' => $this->exportCollection($filters),
                'filterSummary' => $this->filterSummary($filters),
            ]),
        )
            ->driver('cloudflare')
            ->format('a4')
            ->download($filename);
    }

    private function filterSummary(SubjectFilters $filters): string
    {
        $bits = [];

        if ($filters->search !== '') {
            $bits[] = 'Search: "' . $filters->search . '"';
        }
        if ($filters->departmentId !== '') {
            if ($d = Department::find($filters->departmentId)) {
                $bits[] = 'Department: ' . $d->name;
            }
        }
        if ($filters->curriculumId !== '') {
            if ($c = Curriculum::find($filters->curriculumId)) {
                $bits[] = 'Curriculum: ' . $c->name;
            }
        }
        if ($filters->pathwayId !== '') {
            if ($p = Pathway::find($filters->pathwayId)) {
                $bits[] = 'Pathway: ' . $p->name;
            }
        }
        if ($filters->type !== '') {
            $bits[] = 'Type: ' . ucfirst($filters->type);
        }
        if ($filters->isActive !== '') {
            $bits[] = 'Status: ' . ($filters->isActive === '1' ? 'Active' : 'Inactive');
        }
        if ($filters->trashed !== '') {
            $bits[] = 'Trashed: ' . $filters->trashed;
        }

        return implode(' • ', $bits);
    }
}