<?php

declare(strict_types=1);

use App\Http\Controllers\Tenant\AcademicPeriodController;
use App\Http\Controllers\Tenant\AcademicYearController;
use App\Http\Controllers\Tenant\ClassModelController;
use App\Http\Controllers\Tenant\ClassStreamController;
use App\Http\Controllers\Tenant\CourseController;
use App\Http\Controllers\Tenant\CurriculumController;
use App\Http\Controllers\Tenant\DashboardController;
use App\Http\Controllers\Tenant\DepartmentController;
use App\Http\Controllers\Tenant\ExamController;
use App\Http\Controllers\Tenant\ExamMarkController;
use App\Http\Controllers\Tenant\FacultyController;
use App\Http\Controllers\Tenant\GradingClassificationController;
use App\Http\Controllers\Tenant\GradingScaleController;
use App\Http\Controllers\Tenant\GradingSystemController;
use App\Http\Controllers\Tenant\HomeController;
use App\Http\Controllers\Tenant\PathwayController;
use App\Http\Controllers\Tenant\ProgrammeController;
use App\Http\Controllers\Tenant\SchoolController;
use App\Http\Controllers\Tenant\Settings\SchoolContactController;
use App\Http\Controllers\Tenant\Settings\SchoolImageController;
use App\Http\Controllers\Tenant\Settings\SchoolProfileController;
use App\Http\Controllers\Tenant\Settings\SchoolThemeController;
use App\Http\Controllers\Tenant\StaffController;
use App\Http\Controllers\Tenant\StreamController;
use App\Http\Controllers\Tenant\StudentController;
use App\Http\Controllers\Tenant\SubjectController;
use App\Http\Controllers\Tenant\UnitController;
use Illuminate\Support\Facades\Route;
use Stancl\Tenancy\Middleware\InitializeTenancyByDomain;
use Stancl\Tenancy\Middleware\PreventAccessFromCentralDomains;

/*
|--------------------------------------------------------------------------
| Tenant Routes
|--------------------------------------------------------------------------
*/

Route::middleware([
    'web',
    InitializeTenancyByDomain::class,
    PreventAccessFromCentralDomains::class,
])->group(function () {

    /*
    |-----------------------------------------------------------------------
    | Public Frontend Routes
    |-----------------------------------------------------------------------
    */

    Route::get('/', [HomeController::class, 'index'])->name('home');
    Route::inertia('/contact-us', 'contact-us')->name('contact-us');

    /*
    |-----------------------------------------------------------------------
    | Authenticated Routes
    |-----------------------------------------------------------------------
    */

    Route::middleware(['auth', 'verified', 'check-access'])->group(function () {
        /*
        |-----------------------------------------------------------------------
        | Dashboard
        |-----------------------------------------------------------------------
        */

        Route::prefix('dashboard')->group(function () {
            Route::get('/', [DashboardController::class, 'index'])->name('dashboard');
            Route::get('/live', [DashboardController::class, 'live'])->name('dashboard.live');
        });

        /*
        |-----------------------------------------------------------------------
        | Resource Routes (CRUD Operations)
        |-----------------------------------------------------------------------
        */

        Route::resources([
            'academic-years' => AcademicYearController::class,
            'academic-periods' => AcademicPeriodController::class,
            'faculties' => FacultyController::class,
            'schools' => SchoolController::class,
            'departments' => DepartmentController::class,
            'programmes' => ProgrammeController::class,
            'courses' => CourseController::class,
            'units' => UnitController::class,
            'staff' => StaffController::class,
            'students' => StudentController::class,
            'grading-systems' => GradingSystemController::class,
            'grading-scales' => GradingScaleController::class,
            'grading-classifications' => GradingClassificationController::class,
            'streams' => StreamController::class,
            'classes' => ClassModelController::class,
            'class-streams' => ClassStreamController::class,
            'curricula' => CurriculumController::class,
            'pathways' => PathwayController::class,
            'subjects' => SubjectController::class,
            'exams' => ExamController::class,
        ]);

        Route::get('/marks-entry', [ExamMarkController::class, 'entry'])
            ->name('marks.entry');

        Route::prefix('exams')->name('exams.')->group(function () {
            Route::post('/{exam}/publish', [ExamController::class, 'publish'])
                ->name('publish');
            Route::post('/{exam}/recompute', [ExamController::class, 'recompute'])
                ->name('recompute');

            Route::get('/{exam}/marks/setup', [ExamMarkController::class, 'setup'])
                ->name('marks.setup');
            Route::get('/{exam}/marks/grid', [ExamMarkController::class, 'grid'])
                ->name('marks.grid');
            Route::post('/{exam}/marks', [ExamMarkController::class, 'bulkStore'])
                ->name('marks.store');

            Route::get('/{exam}/marks', [ExamMarkController::class, 'index'])
                ->name('marks.index');
        });

        /*
        |-----------------------------------------------------------------------
        | Attachable Images
        |-----------------------------------------------------------------------
        */
        Route::prefix('{ownerType}')->whereIn('ownerType', ['faculties', 'schools', 'departments', 'programmes', 'courses'])->group(function () {
            Route::post('/{owner}/images', [SchoolImageController::class, 'store'])
                ->whereNumber('owner')
                ->name('images.store');
            Route::put('/{owner}/images/{schoolImage}', [SchoolImageController::class, 'update'])
                ->whereNumber(['owner', 'schoolImage'])
                ->name('images.update');
            Route::delete('/{owner}/images/{schoolImage}', [SchoolImageController::class, 'destroy'])
                ->whereNumber(['owner', 'schoolImage'])
                ->name('images.destroy');
        });

        /*
        |-----------------------------------------------------------------------
        | System Settings
        |-----------------------------------------------------------------------
        */
        Route::prefix('system-settings')->group(function () {
            Route::resources([
                'school-profile' => SchoolProfileController::class,
                'school-themes' => SchoolThemeController::class,
                'school-contacts' => SchoolContactController::class,
                'school-images' => SchoolImageController::class,
            ]);
        });
    });

    /*
    |-----------------------------------------------------------------------
    | Settings
    |-----------------------------------------------------------------------
    */

    require __DIR__ . '/settings.php';
});