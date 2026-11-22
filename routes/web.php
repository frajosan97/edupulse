<?php

use App\Http\Controllers\Landlord\DashboardController;
use App\Http\Controllers\Landlord\DatabaseController;
use App\Http\Controllers\Landlord\DemoRequestController;
use App\Http\Controllers\Landlord\HomeController;
use App\Http\Controllers\Landlord\InvoiceController;
use App\Http\Controllers\Landlord\MessageController;
use App\Http\Controllers\Landlord\ModuleController;
use App\Http\Controllers\Landlord\PaymentController;
use App\Http\Controllers\Landlord\TenantController;
use Illuminate\Support\Facades\Route;

/*
|-----------------------------------------------------------------------
| Public Frontend Routes
|-----------------------------------------------------------------------
*/

Route::get('/', [HomeController::class, 'index'])->name('landlord.home');

/*
|-----------------------------------------------------------------------
| Authenticated Routes
|-----------------------------------------------------------------------
*/
Route::middleware(['auth', 'verified'])->group(function () {
    /*
    |-----------------------------------------------------------------------
    | Dashboard
    |-----------------------------------------------------------------------
    */

    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('/dashboard/live', [DashboardController::class, 'live'])->name('dashboard.live');

    /*
    |-----------------------------------------------------------------------
    | Resource Routes (CRUD Operations)
    |-----------------------------------------------------------------------
    */

    Route::resources([
        'modules' => ModuleController::class,
        'tenants' => TenantController::class,
        'invoices' => InvoiceController::class,
        'payments' => PaymentController::class,
        'messages' => MessageController::class,
        'databases' => DatabaseController::class,
        'demo-requests' => DemoRequestController::class,
    ]);
});

/*
|-----------------------------------------------------------------------
| Settings
|-----------------------------------------------------------------------
*/
require __DIR__ . '/settings.php';