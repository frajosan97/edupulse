<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ModuleCheckRedirectory
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        /*
        |-----------------------------------------------------------------------
        | Redirect to dashboard
        |-----------------------------------------------------------------------
        */
        if (isModule() && $request->is('/')) {
            if (currentModule() === 'applications') {
                return redirect()->route('applications_home');
            }

            return redirect()->route('dashboard');
        }

        /*
        |-----------------------------------------------------------------------
        | Go next
        |-----------------------------------------------------------------------
        */
        return $next($request);
    }
}
