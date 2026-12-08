<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Storage;

class SchoolImage extends Model
{
    use HasFactory, SoftDeletes;

    public const RESOURCE_COLUMNS = [
        'id',
        'imageable_type',      // NEW
        'imageable_id',        // NEW
        'image_type',
        'disk',
        'image_path',
        'provider',
        'provider_asset_id',
        'image_size',
        'image_width',
        'image_height',
        'alt_text',
        'caption',
        'title',
        'subtitle',
        'description',
        'button_text',
        'button_url',
        'open_in_new_tab',
        'background_overlay',
        'display_order',
        'is_public',
        'is_active',
        'start_date',
        'end_date',
        'created_at',
    ];

    public const IMAGE_TYPES = [
        'logo',
        'favicon',
        'hero',
        'banner',
        'gallery',
        'staff',
        'student',
        'event',
        'news',
        'background',
        'other',
    ];

    public const DISKS = [
        'public',
        'local',
    ];

    public const PROVIDERS = [
        'local',
        'cloudinary',
        's3',
        'external',
    ];

    public const SORTS = [
        'image_type',
        'provider',
        'image_size',
        'title',
        'display_order',
        'is_public',
        'is_active',
        'start_date',
        'end_date',
        'created_at',
    ];

    public const SORT_DIRECTIONS = ['asc', 'desc'];

    public const DEFAULT_SORT = 'display_order';
    public const DEFAULT_SORT_DIRECTION = 'asc';
    public const DEFAULT_PAGE_SIZE = 10;
    public const PAGE_SIZES = [10, 25, 50, 100];

    /**
     * Morph map aliases the frontend/resource may use.
     * Keep in sync with Relation::enforceMorphMap() in a service provider.
     */
    public const OWNER_TYPES = [
        'school' => \App\Models\School::class,
        'department' => \App\Models\Department::class,
        'programme' => \App\Models\Programme::class,
        'course' => \App\Models\Course::class,
        'faculty' => \App\Models\Faculty::class,
    ];

    protected $fillable = [
        'imageable_type',      // NEW
        'imageable_id',        // NEW
        'image_type',
        'disk',
        'image_path',
        'provider',
        'provider_asset_id',
        'image_size',
        'image_width',
        'image_height',
        'alt_text',
        'caption',
        'title',
        'subtitle',
        'description',
        'button_text',
        'button_url',
        'open_in_new_tab',
        'background_overlay',
        'display_order',
        'is_public',
        'is_active',
        'start_date',
        'end_date',
    ];

    protected function casts(): array
    {
        return [
            'imageable_id' => 'integer',          // NEW
            'image_size' => 'integer',
            'image_width' => 'integer',
            'image_height' => 'integer',
            'background_overlay' => 'integer',
            'display_order' => 'integer',
            'open_in_new_tab' => 'boolean',
            'is_public' => 'boolean',
            'is_active' => 'boolean',
            'start_date' => 'datetime',
            'end_date' => 'datetime',
        ];
    }

    protected $appends = [
        'url',
        'is_current',
    ];

    /*
    |--------------------------------------------------------------------------
    | Relationships
    |--------------------------------------------------------------------------
    */

    public function imageable(): MorphTo
    {
        return $this->morphTo();
    }

    /*
    |--------------------------------------------------------------------------
    | Scopes
    |--------------------------------------------------------------------------
    */

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeInactive(Builder $query): Builder
    {
        return $query->where('is_active', false);
    }

    public function scopePublic(Builder $query): Builder
    {
        return $query->where('is_public', true);
    }

    public function scopePrivate(Builder $query): Builder
    {
        return $query->where('is_public', false);
    }

    public function scopeOfType(Builder $query, string $type): Builder
    {
        return $query->where('image_type', $type);
    }

    public function scopeBranding(Builder $query): Builder
    {
        return $query->whereIn('image_type', ['logo', 'favicon']);
    }

    public function scopeOrdered(Builder $query): Builder
    {
        return $query
            ->orderBy('display_order')
            ->orderBy('id');
    }

    public function scopeCurrentlyVisible(Builder $query): Builder
    {
        $now = now();

        return $query
            ->active()
            ->where(function (Builder $query) use ($now): void {
                $query->whereNull('start_date')
                    ->orWhere('start_date', '<=', $now);
            })
            ->where(function (Builder $query) use ($now): void {
                $query->whereNull('end_date')
                    ->orWhere('end_date', '>=', $now);
            });
    }

    public function scopeSlides(Builder $query): Builder
    {
        return $query->ofType('hero');
    }

    /**
     * Scope to images owned by a given model instance.
     * NEW
     */
    public function scopeForOwner(Builder $query, Model $owner): Builder
    {
        return $query->whereMorphedTo('imageable', $owner);
    }

    /**
     * Scope to images that have no owner (school-level / unassigned).
     * NEW
     */
    public function scopeUnowned(Builder $query): Builder
    {
        return $query->whereNull('imageable_type')
            ->whereNull('imageable_id');
    }

    /**
     * Scope to a specific morph alias (e.g. 'programme').
     * NEW
     */
    public function scopeForOwnerType(Builder $query, string $type): Builder
    {
        $class = self::OWNER_TYPES[$type] ?? $type;

        return $query->where('imageable_type', $class);
    }

    public function scopeFiltered(
        Builder $query,
        array $filters
    ): Builder {
        $search = trim((string) ($filters['search'] ?? ''));

        if ($search !== '') {
            $term = '%' . addcslashes($search, '\\%_') . '%';

            $query->where(function (Builder $query) use ($term): void {
                $query->where('title', 'like', $term)
                    ->orWhere('subtitle', 'like', $term)
                    ->orWhere('alt_text', 'like', $term)
                    ->orWhere('caption', 'like', $term)
                    ->orWhere('image_path', 'like', $term)
                    ->orWhere('image_type', 'like', $term);
            });
        }

        $imageType = (string) ($filters['image_type'] ?? '');

        if (in_array($imageType, self::IMAGE_TYPES, true)) {
            $query->where('image_type', $imageType);
        }

        $provider = (string) ($filters['provider'] ?? '');

        if (in_array($provider, self::PROVIDERS, true)) {
            $query->where('provider', $provider);
        }

        $disk = (string) ($filters['disk'] ?? '');

        if (in_array($disk, self::DISKS, true)) {
            $query->where('disk', $disk);
        }

        // NEW — filter by owner type and/or owner id
        $ownerType = (string) ($filters['imageable_type'] ?? '');

        if (isset(self::OWNER_TYPES[$ownerType])) {
            $query->forOwnerType($ownerType);
        }

        if (
            array_key_exists('imageable_id', $filters)
            && $filters['imageable_id'] !== null
            && $filters['imageable_id'] !== ''
        ) {
            $query->where('imageable_id', (int) $filters['imageable_id']);
        }

        // NEW — filter by ownerless images
        if (filter_var($filters['unowned'] ?? false, FILTER_VALIDATE_BOOLEAN)) {
            $query->unowned();
        }

        foreach (['is_active', 'is_public'] as $field) {
            if (
                array_key_exists($field, $filters)
                && $filters[$field] !== null
            ) {
                $value = filter_var(
                    $filters[$field],
                    FILTER_VALIDATE_BOOLEAN
                );

                $query->where($field, $value);
            }
        }

        if (!empty($filters['visibility'])) {
            if ($filters['visibility'] === 'visible') {
                $query->currentlyVisible();
            } elseif ($filters['visibility'] === 'scheduled') {
                $query->where('start_date', '>', now());
            } elseif ($filters['visibility'] === 'expired') {
                $query->whereNotNull('end_date')
                    ->where('end_date', '<', now());
            }
        }

        $sort = (string) ($filters['sort'] ?? self::DEFAULT_SORT);

        $direction = strtolower(
            (string) ($filters['dir'] ?? self::DEFAULT_SORT_DIRECTION)
        );

        if (!in_array($sort, self::SORTS, true)) {
            $sort = self::DEFAULT_SORT;
        }

        if (!in_array($direction, self::SORT_DIRECTIONS, true)) {
            $direction = self::DEFAULT_SORT_DIRECTION;
        }

        return $query->orderBy('school_images.' . $sort, $direction);
    }

    /*
    |--------------------------------------------------------------------------
    | Accessors
    |--------------------------------------------------------------------------
    */

    public function getUrlAttribute(): ?string
    {
        if (!$this->image_path) {
            return null;
        }

        if (
            $this->provider === 'external'
            || filter_var($this->image_path, FILTER_VALIDATE_URL)
        ) {
            return $this->image_path;
        }

        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk($this->disk ?: 'public');

        return $disk->url($this->image_path);
    }

    public function getIsCurrentAttribute(): bool
    {
        if (!$this->is_active) {
            return false;
        }

        $now = now();

        if ($this->start_date && $this->start_date->isAfter($now)) {
            return false;
        }

        if ($this->end_date && $this->end_date->isBefore($now)) {
            return false;
        }

        return true;
    }

    /**
     * Morph alias of the owner (e.g. 'programme') or null.
     * NEW
     */
    public function getOwnerTypeAttribute(): ?string
    {
        if (!$this->imageable_type) {
            return null;
        }

        $alias = array_search($this->imageable_type, self::OWNER_TYPES, true);

        return $alias !== false ? $alias : $this->imageable_type;
    }

    /*
    |--------------------------------------------------------------------------
    | Helpers
    |--------------------------------------------------------------------------
    */

    public function deleteFile(): bool
    {
        if (!$this->image_path) {
            return false;
        }

        if (
            $this->provider === 'external'
            || filter_var($this->image_path, FILTER_VALIDATE_URL)
        ) {
            return false;
        }

        $disk = Storage::disk($this->disk ?: 'public');

        return $disk->exists($this->image_path)
            ? $disk->delete($this->image_path)
            : false;
    }

    public function isSlide(): bool
    {
        return $this->image_type === 'hero';
    }

    public function isBranding(): bool
    {
        return in_array($this->image_type, ['logo', 'favicon'], true);
    }

    /**
     * Whether this image is attached to any owner.
     * NEW
     */
    public function isOwned(): bool
    {
        return $this->imageable_type !== null
            && $this->imageable_id !== null;
    }

    /**
     * Whether this image is attached to the given owner.
     * NEW
     */
    public function isOwnedBy(Model $owner): bool
    {
        return $this->imageable_type === $owner->getMorphClass()
            && (int) $this->imageable_id === (int) $owner->getKey();
    }

    /*
    |--------------------------------------------------------------------------
    | Options
    |--------------------------------------------------------------------------
    */

    /**
     * @return array<string, string>
     */
    public static function typeOptions(): array
    {
        return [
            'logo' => 'Logo',
            'favicon' => 'Favicon',
            'hero' => 'Hero / Slideshow',
            'banner' => 'Banner',
            'gallery' => 'Gallery',
            'staff' => 'Staff',
            'student' => 'Student',
            'event' => 'Event',
            'news' => 'News',
            'background' => 'Background',
            'other' => 'Other',
        ];
    }

    /**
     * @return array<string, string>
     */
    public static function diskOptions(): array
    {
        return [
            'public' => 'Public',
            'local' => 'Local',
        ];
    }

    /**
     * @return array<string, string>
     */
    public static function providerOptions(): array
    {
        return [
            'local' => 'Local Upload',
            'cloudinary' => 'Cloudinary',
            's3' => 'Amazon S3',
            'external' => 'External URL',
        ];
    }

    /**
     * @return array<string, string>
     */
    public static function ownerTypeOptions(): array
    {
        return [
            'school' => 'School',
            'department' => 'Department',
            'programme' => 'Programme',
            'course' => 'Course',
            'faculty' => 'Faculty',
        ];
    }
}