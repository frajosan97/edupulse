<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class EnsureRightUserAccess
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $module = currentModule();

        /*
        |-----------------------------------------------------------------------
        | 1. Ensure user is authenticated
        |-----------------------------------------------------------------------
        */
        if (!$user) {
            return $next($request);
        }

        /*
        |-----------------------------------------------------------------------
        | 2. Ensure user is assigned to at least one role
        |-----------------------------------------------------------------------
        */
        if ($user->roles->isEmpty()) {
            $this->logoutUser($request);

            throw ValidationException::withMessages([
                'email' => ['You are not assigned to any role. Please contact your administrator.'],
            ]);
        }

        /*
        |-----------------------------------------------------------------------
        | 3. Check if any assigned role matches the current module
        |-----------------------------------------------------------------------
        */
        // Safely extract the module identifier (handles object, string, or null)
        $moduleIdentifier = is_object($module) ? $module->slug ?? $module->name : $module;

        if ($moduleIdentifier && !$user->hasRole($moduleIdentifier)) {
            $this->logoutUser($request);

            throw ValidationException::withMessages([
                'email' => ['These credentials do not match our records.'],
            ]);
        }

        /*
        |-----------------------------------------------------------------------
        | Go next
        |-----------------------------------------------------------------------
        */
        return $next($request);
    }

    /**
     * Log the user out and invalidate the session.
     */
    protected function logoutUser(Request $request): void
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }
}