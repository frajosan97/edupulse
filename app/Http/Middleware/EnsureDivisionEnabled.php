<?php

declare(strict_types=1);

namespace App\Http\Middleware;

use App\Enums\DivisionLevel;
use App\Models\SchoolProfile;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpFoundation\Response;

class EnsureDivisionEnabled
{
    public function handle(Request $request, Closure $next, string $level): Response
    {
        // Skip on landlord / non-tenant contexts — no school_profiles table there.
        if (!tenant()) {
            return $next($request);
        }

        if (!Schema::hasTable('school_profiles')) {
            return $next($request);
        }

        $division = DivisionLevel::tryFrom($level);

        if ($division === null) {
            return $next($request);
        }

        $highest = SchoolProfile::highestLevel();

        if (!in_array($division, DivisionLevel::atOrBelow($highest), true)) {
            abort(404);
        }

        return $next($request);
    }
}