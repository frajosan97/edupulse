<?php

declare(strict_types=1);

namespace App\Enums;

enum PaymentMethod: string
{
    case Cash = 'cash';
    case Mpesa = 'mpesa';
    case Kcb = 'kcb';
    case Equity = 'equity';
    case BankTransfer = 'bank_transfer';
    case Cheque = 'cheque';
    case Card = 'card';
    case Other = 'other';

    public function label(): string
    {
        return match ($this) {
            self::Cash => 'Cash',
            self::Mpesa => 'M-Pesa',
            self::Kcb => 'KCB Bank',
            self::Equity => 'Equity Bank',
            self::BankTransfer => 'Bank Transfer',
            self::Cheque => 'Cheque',
            self::Card => 'Card',
            self::Other => 'Other',
        };
    }

    public function isBank(): bool
    {
        return in_array($this, [self::Kcb, self::Equity, self::BankTransfer], true);
    }

    public function isMobile(): bool
    {
        return $this === self::Mpesa;
    }

    public function needsReference(): bool
    {
        return $this !== self::Cash;
    }

    public function needsPhone(): bool
    {
        return $this === self::Mpesa;
    }

    public function needsBankDetails(): bool
    {
        return in_array($this, [self::Kcb, self::Equity], true);
    }

    public function needsChequeNumber(): bool
    {
        return $this === self::Cheque;
    }

    /** @return array<int, string> */
    public static function codes(): array
    {
        return array_map(fn(self $m) => $m->value, self::cases());
    }

    /** @return array<int, array{value: string, label: string}> */
    public static function options(): array
    {
        return array_map(
            fn(self $m) => ['value' => $m->value, 'label' => $m->label()],
            self::cases(),
        );
    }
}