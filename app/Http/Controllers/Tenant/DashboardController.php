<?php

namespace App\Http\Controllers\Tenant;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $user = auth()->user();
        $tenant = tenancy()->tenant;

        abort_unless($user && $tenant, 500, 'Tenant or user not resolved.');

        $role = $user->roles()->orderBy('name')->first();
        abort_unless($role, 403, 'User has no assigned role.');

        $folderName = $tenant->institution_type;
        if (in_array($tenant->institution_type, ['college', 'university'])) {
            $folderName = 'college_university';
        } else {
            $folderName = 'primary_secondary';
        }

        $page = sprintf(
            '%s/dashboards/%s',
            $folderName,
            $role->name
        );

        return Inertia::render($page);
    }
}
