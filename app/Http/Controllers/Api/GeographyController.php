<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Constituency;
use App\Models\County;
use App\Models\Location;
use App\Models\Ward;
use Illuminate\Http\JsonResponse;

class GeographyController extends Controller
{
    public function counties(): JsonResponse
    {
        return response()->json([
            'data' => County::query()
                ->select(['id', 'code', 'name'])
                ->orderBy('name')
                ->get(),
        ]);
    }

    public function constituencies(County $county): JsonResponse
    {
        return response()->json([
            'data' => Constituency::query()
                ->where('county_id', $county->id)
                ->select(['id', 'code', 'name'])
                ->orderBy('name')
                ->get(),
        ]);
    }

    public function wards(Constituency $constituency): JsonResponse
    {
        return response()->json([
            'data' => Ward::query()
                ->where('constituency_id', $constituency->id)
                ->select(['id', 'code', 'name'])
                ->orderBy('name')
                ->get(),
        ]);
    }

    public function locations(Ward $ward): JsonResponse
    {
        return response()->json([
            'data' => Location::query()
                ->where('ward_id', $ward->id)
                ->select(['id', 'code', 'name'])
                ->orderBy('name')
                ->get(),
        ]);
    }
}