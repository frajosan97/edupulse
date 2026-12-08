<?php

declare(strict_types=1);

namespace App\Exceptions\Landlord;

use RuntimeException;

class DomainException extends RuntimeException
{
    public static function invalidTransition(string $from, string $to): self
    {
        return new self("Cannot transition tenant from [{$from}] to [{$to}].");
    }

    public static function cannotDelete(string $reason): self
    {
        return new self($reason);
    }

    public static function notFound(string $resource): self
    {
        return new self("The requested {$resource} could not be found.");
    }
}