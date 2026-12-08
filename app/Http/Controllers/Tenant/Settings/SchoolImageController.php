<?php

declare(strict_types=1);

namespace App\Http\Controllers\Tenant\Settings;

use App\Data\Tenant\Settings\SchoolImageFilters;
use App\Http\Controllers\Controller;
use App\Http\Requests\Tenant\Settings\StoreSchoolImageRequest;
use App\Http\Requests\Tenant\Settings\UpdateSchoolImageRequest;
use App\Http\Resources\Tenant\Settings\SchoolImageResource;
use App\Concerns\HasSchoolImages;
use App\Models\Course;
use App\Models\Department;
use App\Models\Faculty;
use App\Models\Programme;
use App\Models\School;
use App\Models\SchoolImage;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Throwable;

class SchoolImageController extends Controller
{
    private const DEFAULT_DISK = 'public';

    private const STORAGE_PATH = 'school-images';

    /**
     * Owner type (URL segment) => model class.
     * Keep in sync with SchoolImage::OWNER_TYPES.
     */
    private const OWNERS = [
        'faculties' => Faculty::class,
        'schools' => School::class,
        'departments' => Department::class,
        'programmes' => Programme::class,
        'courses' => Course::class,
    ];

    /*
    |--------------------------------------------------------------------------
    | Index
    |--------------------------------------------------------------------------
    */

    public function index(Request $request): Response
    {
        $filters = SchoolImageFilters::fromRequest(
            $request,
            SchoolImage::SORTS
        );

        $images = SchoolImage::query()
            ->filtered($filters->toArray())
            ->paginate($filters->perPage)
            ->withQueryString();

        return Inertia::render('system-settings/school-image', [
            'images' => $images->through(
                fn($image) =>
                    (new SchoolImageResource($image))->resolve()
            ),
            'filters' => $filters->toArray(),
            'nextOrder' => (SchoolImage::max('display_order') ?? 0) + 1,
        ]);
    }

    /*
    |--------------------------------------------------------------------------
    | Store
    |--------------------------------------------------------------------------
    */

    public function store(StoreSchoolImageRequest $request): RedirectResponse
    {
        $ownerType = $request->route('ownerType');
        $ownerId = $request->route('owner');

        $owner = null;

        if ($ownerType !== null && $ownerId !== null) {
            $owner = $this->resolveOwner((string) $ownerType, (string) $ownerId);
            $this->authorizeOwner($owner);
        }

        $data = $request->validated();

        if (!$this->hasFileOrUrl($data)) {
            throw ValidationException::withMessages([
                'image' => __('An image file or an external URL is required.'),
            ]);
        }

        $storedPath = null;
        $storedDisk = null;

        try {
            $data = $this->prepareImageData(
                $data,
                $storedPath,
                $storedDisk
            );

            DB::transaction(function () use ($owner, $data): void {
                $this->deactivatePreviousBranding($data['image_type']);

                if ($owner instanceof Model) {
                    $owner->images()->create($data);
                } else {
                    SchoolImage::query()->create($data);
                }
            });
        } catch (Throwable $exception) {
            $this->deleteStoredFile($storedPath, $storedDisk);

            throw $exception;
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Image created successfully.'),
        ]);

        return back();
    }

    /*
    |--------------------------------------------------------------------------
    | Update
    |--------------------------------------------------------------------------
    */

    public function update(
        UpdateSchoolImageRequest $request,
        SchoolImage $schoolImage,
    ): RedirectResponse {
        $owner = $this->ownerFromRoute($request, $schoolImage);

        $data = $request->validated();

        $oldPath = $schoolImage->image_path;
        $oldDisk = $schoolImage->disk;
        $oldProvider = $schoolImage->provider;

        $storedPath = null;
        $storedDisk = null;

        try {
            $data = $this->prepareImageData(
                $data,
                $storedPath,
                $storedDisk,
                $schoolImage->image_type
            );

            DB::transaction(function () use ($schoolImage, $data): void {
                $imageType = $data['image_type'] ?? $schoolImage->image_type;

                $this->deactivatePreviousBranding(
                    $imageType,
                    $schoolImage->id
                );

                $schoolImage->update($data);
            });
        } catch (Throwable $exception) {
            $this->deleteStoredFile($storedPath, $storedDisk);

            throw $exception;
        }

        if ($oldPath && $oldPath !== $schoolImage->image_path) {
            $this->deleteImageFile($oldPath, $oldDisk, $oldProvider);
        }

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Image updated successfully.'),
        ]);

        return back();
    }

    /*
    |--------------------------------------------------------------------------
    | Destroy
    |--------------------------------------------------------------------------
    */

    public function destroy(Request $request, SchoolImage $schoolImage): RedirectResponse
    {
        $this->ownerFromRoute($request, $schoolImage);

        $path = $schoolImage->image_path;
        $disk = $schoolImage->disk;
        $provider = $schoolImage->provider;

        DB::transaction(function () use ($schoolImage): void {
            $schoolImage->delete();
        });

        $this->deleteImageFile($path, $disk, $provider);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => __('Image deleted successfully.'),
        ]);

        return back();
    }

    /*
    |--------------------------------------------------------------------------
    | Owner resolution
    |--------------------------------------------------------------------------
    */

    private function resolveOwner(string $ownerType, string $ownerId): Model
    {
        abort_unless(isset(self::OWNERS[$ownerType]), 404);

        /** @var class-string<Model> $class */
        $class = self::OWNERS[$ownerType];

        abort_unless(
            in_array(HasSchoolImages::class, class_uses_recursive($class), true),
            500,
            "Model {$class} does not use HasSchoolImages."
        );

        return $class::findOrFail($ownerId);
    }

    /**
     * If the route carries an owner, verify the image belongs to it.
     * Returns the owner (or null when unscoped).
     */
    private function ownerFromRoute(Request $request, SchoolImage $schoolImage): ?Model
    {
        $ownerType = $request->route('ownerType');
        $ownerId = $request->route('owner');

        if ($ownerType === null || $ownerId === null) {
            return null;
        }

        $owner = $this->resolveOwner((string) $ownerType, (string) $ownerId);

        $this->authorizeOwner($owner);

        abort_unless($schoolImage->isOwnedBy($owner), 404);

        return $owner;
    }

    private function authorizeOwner(Model $owner): void
    {
        // Replace with your Policy call, e.g. $this->authorize('update', $owner);
    }

    /*
    |--------------------------------------------------------------------------
    | Guards
    |--------------------------------------------------------------------------
    */

    /**
     * @param array<string, mixed> $data
     */
    private function hasFileOrUrl(array $data): bool
    {
        if (($data['image'] ?? null) instanceof UploadedFile) {
            return true;
        }

        $url = $data['image_path'] ?? null;

        return is_string($url)
            && $url !== ''
            && filter_var($url, FILTER_VALIDATE_URL) !== false;
    }

    /*
    |--------------------------------------------------------------------------
    | Image preparation
    |--------------------------------------------------------------------------
    */

    /**
     * @param array<string, mixed> $data
     * @return array<string, mixed>
     */
    private function prepareImageData(
        array $data,
        ?string &$storedPath,
        ?string &$storedDisk,
        ?string $fallbackImageType = null,
    ): array {
        /** @var UploadedFile|null $image */
        $image = $data['image'] ?? null;

        unset($data['image']);

        if ($image instanceof UploadedFile) {
            $disk = $data['disk'] ?? self::DEFAULT_DISK;
            $imageType = $data['image_type'] ?? $fallbackImageType ?? 'other';

            $path = $image->store(
                self::STORAGE_PATH . '/' . $imageType,
                $disk
            );

            if (!$path) {
                throw new RuntimeException('Unable to store the uploaded image.');
            }

            $storedPath = $path;
            $storedDisk = $disk;

            $dimensions = @getimagesize($image->getRealPath());

            $data['disk'] = $disk;
            $data['image_path'] = $path;
            $data['provider'] = 'local';
            $data['image_size'] = $image->getSize();
            $data['image_width'] = $dimensions[0] ?? null;
            $data['image_height'] = $dimensions[1] ?? null;

            return $data;
        }

        if (
            isset($data['image_path'])
            && filter_var($data['image_path'], FILTER_VALIDATE_URL)
        ) {
            $data['provider'] = 'external';
            unset($data['disk']);

            return $data;
        }

        if (
            array_key_exists('image_path', $data)
            && $data['image_path'] === null
        ) {
            unset($data['image_path']);
        }

        unset($data['disk'], $data['provider']);

        return $data;
    }

    /*
    |--------------------------------------------------------------------------
    | File management
    |--------------------------------------------------------------------------
    */

    private function deleteStoredFile(?string $path, ?string $disk): void
    {
        if (!$path || !$disk) {
            return;
        }

        Storage::disk($disk)->delete($path);
    }

    private function deleteImageFile(
        ?string $path,
        ?string $disk,
        ?string $provider,
    ): void {
        if (
            !$path
            || in_array($provider, ['external', 'cloudinary'], true)
        ) {
            return;
        }

        Storage::disk($disk ?: self::DEFAULT_DISK)->delete($path);
    }

    /*
    |--------------------------------------------------------------------------
    | Branding
    |--------------------------------------------------------------------------
    */

    private function deactivatePreviousBranding(string $type, ?int $exceptId = null): void
    {
        if (!in_array($type, ['logo', 'favicon'], true)) {
            return;
        }

        SchoolImage::query()
            ->ofType($type)
            ->active()
            ->when(
                $exceptId !== null,
                fn($query) => $query->where('id', '!=', $exceptId)
            )
            ->update(['is_active' => false]);
    }
}