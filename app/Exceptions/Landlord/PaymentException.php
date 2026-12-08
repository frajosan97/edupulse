<?php

declare(strict_types=1);

namespace App\Exceptions\Landlord;

use RuntimeException;
use Throwable;

class PaymentException extends RuntimeException
{
    public function __construct(
        string $message,
        private readonly int $statusCode = 422,
        ?Throwable $previous = null,
    ) {
        parent::__construct($message, 0, $previous);
    }

    public function statusCode(): int
    {
        return $this->statusCode;
    }

    /*
    |--------------------------------------------------------------------------
    | Named constructors
    |--------------------------------------------------------------------------
    */

    public static function cannotRecord(string $reason): self
    {
        return new self("Cannot record payment: {$reason}");
    }

    public static function exceedsOutstanding(float $outstanding): self
    {
        return new self(sprintf(
            'Payment exceeds outstanding balance of %.2f.',
            $outstanding,
        ));
    }

    public static function onlyPendingEditable(): self
    {
        return new self('Only pending payments can be edited.');
    }

    public static function onlyPendingDeletable(): self
    {
        return new self('Only pending payments can be deleted.');
    }

    public static function invalidTransition(string $from, string $to): self
    {
        return new self("Cannot transition payment from {$from} to {$to}.");
    }

    public static function invalidMethodDetails(string $reason): self
    {
        return new self("Invalid payment details: {$reason}");
    }
}