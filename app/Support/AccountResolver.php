<?php

declare(strict_types=1);

namespace App\Support;

use App\Models\ChartOfAccount;

final class AccountResolver
{
    public const CASH = '1100';
    public const BANK = '1110';
    public const MOBILE_MONEY = '1120';
    public const RECEIVABLE_FEES = '1200';
    public const BINDING_LIABILITY = '2100';
    public const PAYABLE_EXPENSES = '2200';
    public const STUDENT_CREDITS_PAYABLE = '2300';
    public const REVENUE_BINDING = '4100';
    public const REVENUE_OTHER = '4200';
    public const EXPENSE_OPERATING = '5100';
    public const EXPENSE_COST = '5200';

    /** @var array<string, int> */
    private static array $cache = [];

    public static function id(string $code): int
    {
        if (isset(self::$cache[$code])) {
            return self::$cache[$code];
        }

        $id = ChartOfAccount::query()
            ->where('account_code', $code)
            ->value('id');

        if ($id === null) {
            throw new \RuntimeException(
                "System account '{$code}' is missing from chart_of_accounts. Seed it before running finance operations."
            );
        }

        return self::$cache[$code] = (int) $id;
    }

    public static function idForFinancialAccount(int $financialAccountId): int
    {
        $chartId = \App\Models\FinancialAccount::query()
            ->whereKey($financialAccountId)
            ->value('chart_account_id');

        if ($chartId === null) {
            throw new \RuntimeException("Financial account #{$financialAccountId} has no chart_account_id.");
        }

        return (int) $chartId;
    }

    public static function idForExpenseCategory(int $categoryId): int
    {
        $chartId = \App\Models\ExpenseCategory::query()
            ->whereKey($categoryId)
            ->value('chart_account_id');

        return $chartId !== null
            ? (int) $chartId
            : self::id(self::EXPENSE_OPERATING);
    }

    public static function flush(): void
    {
        self::$cache = [];
    }
}