<?php

namespace App\Http\Middleware;

use App\Support\DashboardRegistry;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class EnsureRightUserAccess
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user) {
            return $next($request);
        }

        if ($user->roles->isEmpty()) {
            $this->logoutUser($request);

            throw ValidationException::withMessages([
                'username' => ['You are not assigned to any role. Please contact your administrator.'],
            ]);
        }

        $module = currentModule();

        $moduleIdentifier = is_object($module)
            ? ($module->slug ?? $module->name ?? null)
            : $module;

        $moduleIdentifier = $moduleIdentifier !== null
            ? strtolower((string) $moduleIdentifier)
            : null;

        if ($moduleIdentifier) {
            $allowedRoles = DashboardRegistry::rolesForModule($moduleIdentifier);

            if (!$user->hasAnyRole($allowedRoles)) {
                $this->logoutUser($request);

                throw ValidationException::withMessages([
                    'username' => ["You do not have access to the {$moduleIdentifier} module."],
                ]);
            }
        }

        return $next($request);
    }

    protected function logoutUser(Request $request): void
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
    }
}