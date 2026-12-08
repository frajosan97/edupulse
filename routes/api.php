<?php

use App\Http\Controllers\Api\GeographyController;
use Illuminate\Support\Facades\Route;

Route::prefix('geography')->controller(GeographyController::class)->group(function () {
    Route::get('/counties', 'counties')
        ->name('counties');

    Route::get('/counties/{county}/constituencies', 'constituencies')
        ->name('constituencies');

    Route::get('/constituencies/{constituency}/wards', 'wards')
        ->name('wards');

    Route::get('/wards/{ward}/locations', 'locations')
        ->name('locations');
});