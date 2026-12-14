<?php

declare(strict_types=1);

namespace App\Services;

use App\Enums\DivisionLevel;
use App\Enums\InstitutionType;
use App\Http\Resources\Tenant\Settings\SchoolImageResource;
use App\Models\Landlord\Tenant;
use App\Models\SchoolContact;
use App\Models\SchoolImage;
use App\Models\SchoolProfile;
use App\Models\SchoolTheme;
use Illuminate\Support\Collection;

class ActiveContextService
{
    /*
    |--------------------------------------------------------------------------
    | Resolve Active Context
    |--------------------------------------------------------------------------
    */

    public function resolve(): array
    {
        $tenant = tenant();
        $module = currentModule();

        if (!$tenant || !$this->tenancyInitialized()) {
            return [
                'is_landlord' => true,
                'tenant' => null,
                'current_module' => $module ?: null,
                'primary_domain' => null,
                'data' => $this->landlordData(),
            ];
        }

        $profile = $this->getSchoolProfile();

        return [
            'is_landlord' => false,
            'tenant' => [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'institution_type' => $this->normalizeInstitutionType(
                    $tenant->institution_type
                ),
            ],
            'current_module' => $module ?: null,
            'primary_domain' => $this->primaryDomain($tenant),
            'data' => $this->tenantData($tenant, $profile),
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Tenancy Guard
    |--------------------------------------------------------------------------
    */

    private function tenancyInitialized(): bool
    {
        return tenancy()->initialized;
    }

    /*
    |--------------------------------------------------------------------------
    | Tenant Primary Domain
    |--------------------------------------------------------------------------
    */

    private function primaryDomain(Tenant $tenant): ?string
    {
        if (!$this->tenancyInitialized()) {
            return null;
        }

        return $tenant->domains()
            ->orderByDesc('is_primary')
            ->value('domain');
    }

    /*
    |--------------------------------------------------------------------------
    | School Profile
    |--------------------------------------------------------------------------
    */

    private function getSchoolProfile(): ?SchoolProfile
    {
        if (!$this->tenancyInitialized()) {
            return null;
        }

        return SchoolProfile::query()->first();
    }

    /*
    |--------------------------------------------------------------------------
    | Landlord Context
    |--------------------------------------------------------------------------
    */

    private function landlordData(): array
    {
        return array_replace($this->defaults(), [
            'platform_name' => 'EduPulse',

            'contacts' => [
                'name' => 'EduPulse',
                'abbreviation' => 'EP',
                'phone' => '+254796594366',
                'email' => 'info@edupulse.co.ke',
                'address' => '222-90200 Kitui',
                'motto' => 'Empowering Education Everywhere',
                'mission' => 'To provide quality education to all learners',
                'vision' => 'To provide quality education to all learners',
                'core_values' => [],
                'description' => "EduPulse is Kenya's leading school management platform, designed by educators for educators. Our comprehensive solution integrates all aspects of school administration, from student records to financial management, in one intuitive platform.",
            ],

            'system_portals' => [
                [
                    'name' => 'Request Demo',
                    'url' => '#',
                    'icon' => 'bi bi-envelope',
                ],
            ],

            'stats_data' => [
                ['title' => 'Schools', 'to' => 500, 'suffix' => '+', 'icon' => 'bi bi-buildings'],
                ['title' => 'Students', 'to' => 250, 'suffix' => 'K+', 'icon' => 'bi bi-mortarboard'],
                ['title' => 'Resources', 'to' => 50, 'suffix' => 'K+', 'icon' => 'bi bi-journal-richtext'],
                ['title' => 'Teachers', 'to' => 10, 'suffix' => 'K+', 'icon' => 'bi bi-person-workspace'],
            ],

            'slides' => $this->landlordSlides(),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Tenant Context
    |--------------------------------------------------------------------------
    */

    private function tenantData(Tenant $tenant, ?SchoolProfile $profile): array
    {
        if (!$this->tenancyInitialized()) {
            return $this->landlordData();
        }

        $defaults = $this->defaults();
        $theme = SchoolTheme::getOrCreateSingleton();

        $logo = $this->brandingImage('logo');
        $favicon = $this->brandingImage('favicon');

        $institutionType = $this->resolveInstitutionType($tenant, $profile);

        return array_replace($defaults, [
            'platform_name' => $profile?->school_name
                ?: $tenant->name
                ?: $defaults['platform_name'],

            'highest_division_level' => $profile?->highest_division_level?->value
                ?? $defaults['highest_division_level'],

            // Serialise to the raw string for the frontend — the enum
            // cast on SchoolProfile makes ->institution_type an enum,
            // which cannot be passed through Inertia as-is.
            'institution_type' => $institutionType?->value,

            'modules' => $this->activeModules($tenant),
            'contacts' => $this->tenantContacts($tenant, $profile),

            'themes' => [
                'primary_color' => $theme->primary_color ?: $defaults['themes']['primary_color'],
                'secondary_color' => $theme->secondary_color ?: $defaults['themes']['secondary_color'],
                'accent_color' => $theme->accent_color ?: $defaults['themes']['accent_color'],
                'text_color' => $theme->text_color ?: $defaults['themes']['text_color'],
                'background_color' => $theme->background_color ?: $defaults['themes']['background_color'],
                'font_family' => $theme->font_family ?: $defaults['themes']['font_family'],
                'css_variables' => $theme->css_variables ?? '',
            ],

            'images' => array_replace($defaults['images'], [
                'logo' => $logo ?: $defaults['images']['logo'],
                'favicon' => $favicon ?: $defaults['images']['favicon'],
            ]),

            'system_portals' => $this->systemPortals($tenant, $profile),
            'stats_data' => [],
            'slides' => $this->tenantSlides($tenant, $profile),
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | School Contacts
    |--------------------------------------------------------------------------
    */

    private function tenantContacts(Tenant $tenant, ?SchoolProfile $profile): array
    {
        if (!$this->tenancyInitialized()) {
            return $this->landlordData()['contacts'];
        }

        $contacts = SchoolContact::query()
            ->active()
            ->ordered()
            ->get(['contact_type', 'value', 'is_primary'])
            ->groupBy('contact_type');

        $pick = static function (array $types) use ($contacts): ?string {
            foreach ($types as $type) {
                $group = $contacts->get($type);

                if (!$group || $group->isEmpty()) {
                    continue;
                }

                return $group->firstWhere('is_primary', true)?->value
                    ?: $group->first()?->value;
            }

            return null;
        };

        return [
            'name' => $profile?->school_name ?: $tenant->name ?: '',
            'abbreviation' => $profile?->abbreviation ?: '',
            'phone' => $pick(['phone']) ?: $profile?->phone ?: $tenant->phone ?: '',
            'email' => $pick(['email']) ?: $profile?->email ?: $tenant->email ?: '',
            'address' => $pick(['address', 'location']) ?: $profile?->physical_address ?: $tenant->address ?: '',
            'motto' => $profile?->motto ?? '',
            'mission' => $profile?->mission ?? '',
            'vision' => $profile?->vision ?? '',
            'core_values' => $profile?->core_values ?? [],
            'description' => $pick(['description', 'about']) ?? '',
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Active Modules
    |--------------------------------------------------------------------------
    */

    private function activeModules(Tenant $tenant): array
    {
        if (!$this->tenancyInitialized()) {
            return [];
        }

        return $tenant->modules()
            ->wherePivot('status', 'active')
            ->where(function ($query) {
                $query->whereNull('tenant_modules.expires_at')
                    ->orWhereDate('tenant_modules.expires_at', '>=', today());
            })
            ->get()
            ->map(fn($module) => [
                'id' => $module->id,
                'name' => $module->name,
                'slug' => $module->slug,
                'description' => $module->description,

                'status' => $module->pivot->status,
                'student_count' => $module->pivot->student_count,
                'billing_cycle' => $module->pivot->billing_cycle,

                'activated_at' => $module->pivot->activated_at,
                'expires_at' => $module->pivot->expires_at,
                'billing_start_date' => $module->pivot->billing_start_date,
                'billing_end_date' => $module->pivot->billing_end_date,
            ])
            ->values()
            ->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Branding Images
    |--------------------------------------------------------------------------
    */

    private function brandingImage(string $type): ?string
    {
        if (!$this->tenancyInitialized()) {
            return null;
        }

        $image = SchoolImage::query()
            ->ofType($type)
            ->active()
            ->currentlyVisible()
            ->latest('id')
            ->first();

        if (!$image) {
            return null;
        }

        return SchoolImageResource::make($image)->resolve()['url'] ?? null;
    }

    /*
    |--------------------------------------------------------------------------
    | Tenant Slides
    |--------------------------------------------------------------------------
    */

    private function tenantSlides(Tenant $tenant, ?SchoolProfile $profile): array
    {
        if (!$this->tenancyInitialized()) {
            return $this->landlordSlides();
        }

        $slides = SchoolImage::query()
            ->ofType('hero')
            ->active()
            ->public()
            ->currentlyVisible()
            ->ordered()
            ->get()
            ->map(function ($image) {
                $data = SchoolImageResource::make($image)->resolve();

                return [
                    'id' => $data['id'],
                    'title' => $data['title'] ?? '',
                    'text' => $data['description'] ?? '',
                    'cta' => $data['button_text'] ?? '',
                    'href' => $data['button_url'] ?? '#',
                    'image' => $data['url'],
                    'open_in_new_tab' => (bool) ($data['open_in_new_tab'] ?? false),
                    'background_overlay' => $data['background_overlay'] ?? null,
                    'stat' => [
                        'icon' => 'bi bi-send',
                        'label' => 'Messages delivered today',
                        'value' => '12,480',
                    ],
                ];
            })
            ->values()
            ->all();

        return $slides ?: [$this->welcomeSlide($tenant, $profile)];
    }

    /*
    |--------------------------------------------------------------------------
    | Welcome Slide
    |--------------------------------------------------------------------------
    */

    private function welcomeSlide(Tenant $tenant, ?SchoolProfile $profile): array
    {
        $educationImages = [
            'https://images.unsplash.com/photo-1427504494785-3a9ca7044f45',
            'https://images.unsplash.com/photo-1509062522246-3755977927d7',
            'https://images.unsplash.com/photo-1580582932707-520aed937b7b',
        ];

        return [
            'id' => 'welcome',
            'title' => 'Welcome to ' . ($profile?->school_name ?: $tenant->name ?: 'your school'),
            'text' => $profile?->mission
                ?: 'Your school management platform — manage students, staff, finances, and communication all in one place. Get started by exploring your dashboard.',
            'cta' => 'Learn More',
            'href' => '#about',
            'image' => $educationImages[array_rand($educationImages)],
            'open_in_new_tab' => false,
            'background_overlay' => null,
            'stat' => [
                'icon' => 'bi bi-mortarboard',
                'label' => 'Learners supported',
                'value' => '200+',
            ],
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | Landlord Slides
    |--------------------------------------------------------------------------
    */

    private function landlordSlides(): array
    {
        return [
            [
                'id' => 'sms',
                'title' => 'Bulk SMS Communication',
                'text' => 'Instantly send fee reminders, attendance alerts, examination updates, and announcements.',
                'cta' => 'Send Messages',
                'href' => '#sms',
                'image' => 'https://images.unsplash.com/photo-1556656793-08538906a9f8',
                'open_in_new_tab' => false,
                'background_overlay' => null,
                'stat' => [
                    'icon' => 'bi bi-send',
                    'label' => 'Messages delivered today',
                    'value' => '12,480',
                ],
            ],
            [
                'id' => 'analytics',
                'title' => 'Powerful School Analytics',
                'text' => 'Track student performance, attendance trends, academic progress, and school metrics.',
                'cta' => 'View Analytics',
                'href' => '#analytics',
                'image' => 'https://images.unsplash.com/photo-1551288049-bebda4e38f71',
                'open_in_new_tab' => false,
                'background_overlay' => null,
                'stat' => [
                    'icon' => 'bi bi-graph-up',
                    'label' => 'Average mean score',
                    'value' => '+8.4%',
                ],
            ],
            [
                'id' => 'finance',
                'title' => 'Fee Collection Made Simple',
                'text' => 'Collect fees, issue receipts, and manage school finances efficiently.',
                'cta' => 'Explore Finance',
                'href' => '#finance',
                'image' => 'https://images.unsplash.com/photo-1501504905252-473c47e087f8',
                'open_in_new_tab' => false,
                'background_overlay' => null,
                'stat' => [
                    'icon' => 'bi bi-cash',
                    'label' => 'Total fees collected',
                    'value' => 'KES 1,200,000',
                ],
            ],
        ];
    }

    /*
    |--------------------------------------------------------------------------
    | System Portals
    |--------------------------------------------------------------------------
    */

    private function systemPortals(Tenant $tenant, ?SchoolProfile $profile): array
    {
        if (!$this->tenancyInitialized()) {
            return [];
        }

        $domains = $tenant->domains()
            ->where('is_primary', false)
            ->get();

        if ($this->isHigherEd($tenant, $profile)) {
            return $this->higherEdPortals($tenant, $domains);
        }

        return $domains
            ->map(function ($domain) {
                $subdomain = strtolower(explode('.', $domain->domain)[0]);

                return [
                    'name' => ucfirst($subdomain),
                    'url' => $this->domainUrl($domain->domain),
                    'icon' => $this->portalIcon($subdomain),
                ];
            })
            ->values()
            ->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Higher Education Portals
    |--------------------------------------------------------------------------
    */

    private function higherEdPortals(Tenant $tenant, Collection $domains): array
    {
        $definition = [
            'Student Portal' => 'student',
            'Staff Portal' => 'staff',
            'Online Registration' => 'registration',
            'Jobs' => 'jobs',
            'Tenders' => 'tenders',
        ];

        $rootDomain = $this->rootDomain($tenant, $domains);

        $bySubdomain = $domains->keyBy(
            fn($domain) => strtolower(explode('.', $domain->domain)[0])
        );

        return collect($definition)
            ->map(function (string $subdomain, string $name) use ($bySubdomain, $rootDomain) {
                $domain = $bySubdomain->get($subdomain);

                $host = $domain?->domain
                    ?: ($rootDomain ? "{$subdomain}.{$rootDomain}" : null);

                return [
                    'name' => $name,
                    'url' => $host ? $this->domainUrl($host) : '#',
                    'icon' => $this->portalIcon($subdomain),
                ];
            })
            ->values()
            ->all();
    }

    /*
    |--------------------------------------------------------------------------
    | Institution Classification
    |--------------------------------------------------------------------------
    */

    private function isHigherEd(Tenant $tenant, ?SchoolProfile $profile): bool
    {
        $institutionType = $this->resolveInstitutionType($tenant, $profile);

        return $institutionType === InstitutionType::College
            || $institutionType === InstitutionType::University;
    }

    /**
     * Resolve the institution type from the profile first, then fall
     * back to the tenant. Handles the case where the profile's value
     * is already cast to an InstitutionType enum, or is a raw string,
     * or is null in both places.
     */
    private function resolveInstitutionType(
        Tenant $tenant,
        ?SchoolProfile $profile = null,
    ): ?InstitutionType {
        $value = $profile?->institution_type
            ?? $tenant->institution_type
            ?? null;

        if ($value instanceof InstitutionType) {
            return $value;
        }

        if (is_string($value) && $value !== '') {
            return InstitutionType::tryFrom($value);
        }

        return null;
    }

    /**
     * Normalise any institution type value to its raw string form
     * for JSON/Inertia serialisation.
     */
    private function normalizeInstitutionType(mixed $value): ?string
    {
        if ($value instanceof InstitutionType) {
            return $value->value;
        }

        return is_string($value) && $value !== '' ? $value : null;
    }

    /*
    |--------------------------------------------------------------------------
    | Domain Resolution
    |--------------------------------------------------------------------------
    */

    private function rootDomain(Tenant $tenant, Collection $domains): ?string
    {
        if (!$this->tenancyInitialized()) {
            return null;
        }

        $primary = $tenant->domains()
            ->where('is_primary', true)
            ->value('domain');

        $candidate = $primary ?: $domains->first()?->domain;

        if (!$candidate) {
            return null;
        }

        $labels = explode('.', strtolower($candidate));

        return count($labels) > 2
            ? implode('.', array_slice($labels, 1))
            : implode('.', $labels);
    }

    private function domainUrl(string $domain): string
    {
        return app()->environment('local')
            ? "http://{$domain}:8000"
            : "https://{$domain}";
    }

    /*
    |--------------------------------------------------------------------------
    | Portal Icons
    |--------------------------------------------------------------------------
    */

    private function portalIcon(string $name): string
    {
        return match (strtolower($name)) {
            'admin' => 'bi bi-person',
            'analytics' => 'bi bi-graph-up',
            'finance' => 'bi bi-cash',
            'elearning' => 'bi bi-book',
            'sms' => 'bi bi-chat-dots',
            'student' => 'bi bi-mortarboard',
            'staff' => 'bi bi-person-badge',
            'registration' => 'bi bi-pencil-square',
            'jobs' => 'bi bi-briefcase',
            'tenders' => 'bi bi-file-earmark-text',
            default => 'bi bi-globe',
        };
    }

    /*
    |--------------------------------------------------------------------------
    | Shared Defaults
    |--------------------------------------------------------------------------
    */

    private function defaults(): array
    {
        return [
            'platform_name' => 'EduPulse LMIS',

            'highest_division_level' => DivisionLevel::Faculty->value,
            'institution_type' => null,

            'modules' => [],

            'themes' => [
                'primary_color' => '#0071BC',
                'secondary_color' => '#16a34a',
                'accent_color' => '#f59e0b',
                'text_color' => '#111827',
                'background_color' => '#ffffff',
                'font_family' => 'Inter, sans-serif',
                'css_variables' => '',
            ],

            'images' => [
                'logo' => 'https://i.ibb.co/MDpn15Tc/edupulse-logo.png',
                'favicon' => 'https://i.ibb.co/MDpn15Tc/edupulse-logo.png',
                'welcome' => 'https://i.ibb.co/nNMFty5n/edupulse-welcome.png',
                'background' => 'https://i.ibb.co/zW5m6z54/edupulse-bg.png',
                'stamp' => 'https://i.ibb.co/2tqNn9D/edupulse-stamp.png',
                'signature' => 'https://i.ibb.co/2tqNn9D/edupulse-stamp.png',
                'empty_state_img' => 'https://i.ibb.co/JWfwhymF/empty-state-removebg-preview.png',

                'others' => [
                    'avatar' => 'https://images.unsplash.com/photo-1499714608240-22fc6ad53fb2',
                    'analytics' => 'https://images.unsplash.com/photo-1460925895917-afdab827c52f',
                    'finance' => 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40',
                    'sms' => 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3',
                    'elearning' => 'https://images.unsplash.com/photo-1523240795612-9a054b0db644',
                    'contact' => 'https://images.unsplash.com/photo-1521791055366-0d553872125f',
                ],
            ],

            'system_portals' => [],
            'stats_data' => [],
            'slides' => [],
        ];
    }
}