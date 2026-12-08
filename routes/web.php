<?php

use App\Http\Controllers\Landlord\DashboardController;
use App\Http\Controllers\Landlord\DatabaseController;
use App\Http\Controllers\Landlord\InvoiceController;
use App\Http\Controllers\Landlord\ModuleController;
use App\Http\Controllers\Landlord\PaymentController;
use App\Http\Controllers\Landlord\TenantController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Frontend Routes
|--------------------------------------------------------------------------
*/

Route::inertia('/', 'welcome')->name('home');
Route::inertia('/contact-us', 'contact-us')->name('contact-us');

/*
|--------------------------------------------------------------------------
| Authenticated Routes
|--------------------------------------------------------------------------
*/

Route::middleware(['auth', 'verified'])->group(function () {
    /*
    |--------------------------------------------------------------------------
    | Dashboard
    |--------------------------------------------------------------------------
    */

    Route::prefix('dashboard')->group(function () {
        Route::get('/', [DashboardController::class, 'index'])->name('dashboard');
        Route::get('/live', [DashboardController::class, 'live'])->name('dashboard.live');
    });

    /*
    |--------------------------------------------------------------------------
    | Resource Routes
    |--------------------------------------------------------------------------
    */

    Route::resources([
        'modules' => ModuleController::class,
        'tenants' => TenantController::class,
        'invoices' => InvoiceController::class,
        'payments' => PaymentController::class,
    ]);

    /*
    |--------------------------------------------------------------------------
    | Tenant Lifecycle Actions
    |--------------------------------------------------------------------------
    */

    Route::prefix('tenants/{tenant}')->name('tenants.')->controller(TenantController::class)->group(function () {
        Route::post('/activate', 'activate')->name('activate');
        Route::post('/suspend', 'suspend')->name('suspend');
        Route::post('/resume', 'resume')->name('resume');
        Route::post('/cancel', 'cancel')->name('cancel');
        Route::get('/engagement-agreement', 'engagementAgreement')->name('engagement-agreement');
    });

    /*
    |--------------------------------------------------------------------------
    | Databases Management
    |--------------------------------------------------------------------------
    */

    Route::prefix('database')->name('database.')->controller(DatabaseController::class)->group(function () {
        Route::get('/', 'index')->name('index');
        Route::get('/{tenant}/show', 'show')->name('show');
        Route::post('/{tenant}/migrate', 'migrate')->name('migrate');
        Route::post('/{tenant}/seed', 'seed')->name('seed');
        Route::get('/{tenant}/export/excel', 'exportExcel')->name('export.excel');
        Route::get('/{tenant}/export/sql', 'exportSql')->name('export.sql');
    });
});

/*
|--------------------------------------------------------------------------
| Settings
|--------------------------------------------------------------------------
*/

require __DIR__ . '/settings.php';
