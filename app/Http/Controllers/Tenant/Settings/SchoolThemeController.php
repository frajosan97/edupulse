<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Settings;

use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Settings\UpdateSchoolThemeRequest;
use App\Http\Resources\Tenant\Settings\SchoolThemeResource;
use App\Models\SchoolTheme;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class SchoolThemeController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('system-settings/school-theme', [
            'theme' => SchoolThemeResource::make(
                SchoolTheme::getOrCreateSingleton()
            )->resolve(),
        ]);
    }

    public function update(UpdateSchoolThemeRequest $request): RedirectResponse
    {
        $theme = SchoolTheme::getOrCreateSingleton();

        $theme->update($request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Theme updated.'),
        ]);

        return back();
    }
}