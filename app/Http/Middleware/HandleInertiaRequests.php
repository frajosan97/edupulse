<?php

namespace App\Http\Middleware;

use App\Models\SchoolImage;
use App\Services\ActiveContextService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),

            'name' => config('app.name'),

            'auth' => [
                'user' => $user,
                'roles' => $user ? $user->roles->pluck('name')->toArray() : [],
                'permissions' => $user ? $user->getAllPermissions()->pluck('name')->toArray() : [],
            ],

            'sidebarOpen' => !$request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',

            'context' => fn() => app(ActiveContextService::class)->resolve(),

            // Session flash data is exposed at page.props.flash.
            // (Inertia::flash() data in Inertia v2.3+ is sent separately at page.flash.)
            'flash' => [
                'success' => fn() => $request->session()->get('success'),
                'error' => fn() => $request->session()->get('error'),
                'warning' => fn() => $request->session()->get('warning'),
                'info' => fn() => $request->session()->get('info'),
                'toast' => fn() => $request->session()->get('toast'),
                'auto_print' => fn() => (bool) $request->session()->get('auto_print', false),
                'print_payment_id' => fn() => $request->session()->get('print_payment_id'),
            ],

            'schoolImageOptions' => fn() => [
                'typeOptions' => $this->optionList(SchoolImage::typeOptions()),
                'diskOptions' => $this->optionList(SchoolImage::diskOptions()),
                'providerOptions' => $this->optionList(SchoolImage::providerOptions()),
            ],
        ];
    }

    /**
     * @param array<string, string> $options
     * @return array<int, array{value: string, label: string}>
     */
    private function optionList(array $options): array
    {
        return collect($options)
            ->map(fn(string $label, string $value) => [
                'value' => $value,
                'label' => $label,
            ])
            ->values()
            ->all();
    }
}
