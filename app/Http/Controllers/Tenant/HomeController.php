<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use App\Http\Resources\Tenant\ProgrammeResource;
use App\Http\Resources\Tenant\Settings\SchoolImageResource;
use App\Models\Programme;
use App\Models\SchoolImage;
use Inertia\Inertia;

class HomeController extends Controller
{
    public function index()
    {
        $tenant = tenancy()->tenant;

        $programmes = [];

        if (in_array($tenant->institution_type, ['college', 'university'])) {
            $programmes = Programme::query()
                ->active()
                ->with([
                    'department',
                    ...Programme::imageEagerLoads(),
                ])
                ->orderBy('name')
                ->get();
        }

        $studentLifeImages = SchoolImage::query()
            ->ofType('student')
            ->public()
            ->currentlyVisible()
            ->ordered()
            ->limit(9)
            ->get();

        return Inertia::render('welcome', [
            'programmes' => $programmes,
            'studentLifeImages' => SchoolImageResource::collection($studentLifeImages),
        ]);
    }
}