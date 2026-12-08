<?php

declare(strict_types=1);

namespace App\Concerns;

use App\Models\SchoolImage;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\Relations\MorphOne;

trait HasSchoolImages
{
    public function images(): MorphMany
    {
        return $this->morphMany(SchoolImage::class, 'imageable');
    }

    public function primaryImage(): MorphOne
    {
        return $this->morphOne(SchoolImage::class, 'imageable')
            ->ofType($this->primaryImageType ?? 'banner')
            ->public()
            ->currentlyVisible()
            ->ordered();
    }

    public function displayImage(): MorphOne
    {
        return $this->morphOne(SchoolImage::class, 'imageable')
            ->public()
            ->currentlyVisible()
            ->ordered();
    }

    public function getImageUrlAttribute(): ?string
    {
        return $this->primaryImage?->url
            ?? $this->displayImage?->url;
    }

    /**
     * @return array<int, string>
     */
    public static function imageEagerLoads(): array
    {
        return ['primaryImage', 'displayImage'];
    }
}