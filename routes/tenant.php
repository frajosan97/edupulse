<?php

declare(strict_types=1);

use App\Http\Controllers\Tenant\AcademicPeriodController;
use App\Http\Controllers\Tenant\AcademicYearController;
use App\Http\Controllers\Tenant\CertificateController;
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
use App\Http\Controllers\Tenant\MeritListController;
use App\Http\Controllers\Tenant\PathwayController;
use App\Http\Controllers\Tenant\ProgrammeController;
use App\Http\Controllers\Tenant\ReportCardController;
use App\Http\Controllers\Tenant\SchoolController;
use App\Http\Controllers\Tenant\Settings\SchoolContactController;
use App\Http\Controllers\Tenant\Settings\SchoolImageController;
use App\Http\Controllers\Tenant\Settings\SchoolProfileController;
use App\Http\Controllers\Tenant\Settings\SchoolThemeController;
use App\Http\Controllers\Tenant\StaffController;
use App\Http\Controllers\Tenant\StreamController;
use App\Http\Controllers\Tenant\StudentController;
use App\Http\Controllers\Tenant\StudentSubjectController;
use App\Http\Controllers\Tenant\StudentUnitController;
use App\Http\Controllers\Tenant\SubjectController;
use App\Http\Controllers\Tenant\TranscriptController;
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

        Route::post('students/bulk-assign-class', [StudentController::class, 'bulkAssignClass'])->name('students.bulk-assign-class');

        Route::prefix('students/{student}')->name('students.subjects.')->group(function () {
            Route::get('subjects/available', [StudentSubjectController::class, 'available'])->name('available');
            Route::post('subjects', [StudentSubjectController::class, 'store'])->name('store');
            Route::delete('subjects/{studentSubject}', [StudentSubjectController::class, 'destroy'])->name('destroy');
        });

        /*
        |-----------------------------------------------------------------------
        | Student unit registration (portal)
        |-----------------------------------------------------------------------
        */

        Route::prefix('student-units')->name('student-units.')->group(function () {
            Route::get('/', [StudentUnitController::class, 'index'])->name('index');
            Route::get('available', [StudentUnitController::class, 'available'])->name('available');
            Route::post('/', [StudentUnitController::class, 'store'])->name('store');
            Route::get('{studentUnit}', [StudentUnitController::class, 'show'])->whereNumber('studentUnit')->name('show');
            Route::delete('{studentUnit}', [StudentUnitController::class, 'destroy'])->whereNumber('studentUnit')->name('destroy');
        });

        Route::get('/marks-entry', [ExamMarkController::class, 'entry'])->name('marks.entry');

        Route::prefix('exams')->name('exams.')->group(function () {
            Route::post('/{exam}/publish', [ExamController::class, 'publish'])->name('publish');
            Route::post('/{exam}/recompute', [ExamController::class, 'recompute'])->name('recompute');
            Route::get('/{exam}/marks/setup', [ExamMarkController::class, 'setup'])->name('marks.setup');
            Route::get('/{exam}/marks/grid', [ExamMarkController::class, 'grid'])->name('marks.grid');
            Route::post('/{exam}/marks', [ExamMarkController::class, 'bulkStore'])->name('marks.store');
            Route::get('/{exam}/marks', [ExamMarkController::class, 'index'])->name('marks.index');
        });

        Route::prefix('transcripts')->name('transcripts.')->group(function () {
            Route::get('/', [TranscriptController::class, 'index'])->name('index');
            Route::get('/students/{student}', [TranscriptController::class, 'show'])->name('show');
            Route::get('/students/{student}/pdf', [TranscriptController::class, 'pdf'])->name('pdf');
            Route::post('/bulk', [TranscriptController::class, 'bulk'])->name('bulk');
            Route::get('/bulk/{batch}', [TranscriptController::class, 'bulkStatus'])->name('bulk.status');
            Route::get('/bulk/{batch}/download', [TranscriptController::class, 'bulkDownload'])->name('bulk.download');
            Route::get('/students/{student}/all-years', [TranscriptController::class, 'allYears'])->name('all-years');
            Route::get('/students/{student}/all-years/pdf', [TranscriptController::class, 'allYearsPdf'])->name('all-years.pdf');
        });

        Route::prefix('certificates')->name('certificates.')->group(function () {
            Route::get('/', [CertificateController::class, 'index'])->name('index');
            Route::get('/students/{student}', [CertificateController::class, 'show'])->name('show');
            Route::get('/students/{student}/pdf', [CertificateController::class, 'pdf'])->name('pdf');
            Route::post('/bulk', [CertificateController::class, 'bulk'])->name('bulk');
            Route::get('/bulk/{batch}', [CertificateController::class, 'bulkStatus'])->name('bulk.status');
            Route::get('/bulk/{batch}/download', [CertificateController::class, 'bulkDownload'])->name('bulk.download');
        });

        Route::prefix('merit-lists')->name('merit-lists.')->group(function () {
            Route::get('/', [MeritListController::class, 'index'])->name('index');
            Route::get('/class/{class}', [MeritListController::class, 'show'])->name('show');
            Route::get('/class/{class}/pdf', [MeritListController::class, 'pdf'])->name('pdf');
            Route::get('/class/{class}/excel', [MeritListController::class, 'excel'])->name('excel');
        });

        Route::prefix('report-cards')->name('report-cards.')->group(function () {
            Route::get('/', [ReportCardController::class, 'index'])->name('index');
            Route::get('/students/{student}', [ReportCardController::class, 'show'])->name('show');
            Route::get('/students/{student}/pdf', [ReportCardController::class, 'pdf'])->name('pdf');
            Route::post('/bulk', [ReportCardController::class, 'bulk'])->name('bulk');
            Route::get('/bulk/{batch}', [ReportCardController::class, 'bulkStatus'])->name('bulk.status');
            Route::get('/bulk/{batch}/download', [ReportCardController::class, 'bulkDownload'])->name('bulk.download');
        });

        /*
        |-----------------------------------------------------------------------
        | Attachable Images
        |-----------------------------------------------------------------------
        */
        Route::prefix('{ownerType}')->whereIn('ownerType', ['faculties', 'schools', 'departments', 'programmes', 'courses'])->group(function () {
            Route::post('/{owner}/images', [SchoolImageController::class, 'store'])->whereNumber('owner')->name('images.store');
            Route::put('/{owner}/images/{schoolImage}', [SchoolImageController::class, 'update'])->whereNumber(['owner', 'schoolImage'])->name('images.update');
            Route::delete('/{owner}/images/{schoolImage}', [SchoolImageController::class, 'destroy'])->whereNumber(['owner', 'schoolImage'])->name('images.destroy');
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