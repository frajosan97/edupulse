<?php

declare(strict_types=1);

namespace App\Services\Landlord;

use App\Models\Landlord\Tenant;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\File;
use Spatie\LaravelPdf\Facades\Pdf;
use Spatie\LaravelPdf\PdfBuilder;

class TenantAgreementPdfService
{
    public function generate(Tenant $tenant): string
    {
        $directory = storage_path("app/private/tenant-documents/{$tenant->getKey()}");
        File::ensureDirectoryExists($directory);

        $path = "{$directory}/software-subscription-agreement.pdf";

        $this->builder($tenant)->save($path);

        return $path;
    }

    public function builder(Tenant $tenant): PdfBuilder
    {
        $tenant->loadMissing([
            'moduleAssignments.module',
            'county:id,name',
            'constituency:id,name',
            'ward:id,name',
        ]);

        $currency = $tenant->currency ?: 'KES';

        $totalAmount = $tenant->moduleAssignments
            ->where('status', 'active')
            ->sum(fn($a) => (float) ($a->custom_amount ?? 0));

        // CarbonImmutable (or Carbon, depending on app config) — both satisfy CarbonInterface
        $effectiveDate = $tenant->activated_at ?? now();
        $documentNumber = $this->documentNumber($tenant, $effectiveDate);
        $documentVersion = '1.0';

        $documentHash = hash('sha256', implode('|', [
            $tenant->getKey(),
            $tenant->status,
            $tenant->updated_at?->toIso8601String() ?? '',
            $documentVersion,
            $documentNumber,
            $totalAmount,
        ]));

        return Pdf::view('pdf.landlord.software-subscription-agreement', [
            'tenant' => $tenant,
            'landlord' => config('landlord'),
            'modules' => $tenant->moduleAssignments,
            'currency' => $currency,
            'totalAmount' => $totalAmount,
            'generatedAt' => now(),
            'effectiveDate' => $effectiveDate,
            'documentNumber' => $documentNumber,
            'documentVersion' => $documentVersion,
            'documentHash' => strtoupper(substr($documentHash, 0, 32)),
        ])
            ->format('a4')
            ->withBrowsershot(fn($b) => $b->margins(0, 0, 0, 0)->noSandbox());
    }

    protected function documentNumber(Tenant $tenant, CarbonInterface $effectiveDate): string
    {
        $shortHash = strtoupper(substr(
            hash('sha256', implode('|', [
                $tenant->getKey(),
                $tenant->name,
                $tenant->status,
                $effectiveDate->toDateString(),
            ])),
            0,
            8
        ));

        return sprintf(
            'SSA-%s-%s-%s',
            str_pad((string) $tenant->getKey(), 6, '0', STR_PAD_LEFT),
            $effectiveDate->format('Ymd'),
            $shortHash,
        );
    }
}