<?php

declare(strict_types=1);

namespace Database\Seeders\Landlord;

use App\Models\Landlord\PaymentMethod;
use Illuminate\Database\Seeder;

class PaymentMethodSeeder extends Seeder
{
    public function run(): void
    {
        $methods = [
            [
                'code' => 'MPESA',
                'name' => 'M-Pesa',
                'icon' => '📲',
                'is_active' => true,
                'config' => [
                    'fields' => [
                        ['key' => 'mpesa_code', 'label' => 'M-Pesa Transaction Code', 'type' => 'string', 'required' => true],
                        ['key' => 'mpesa_phone', 'label' => 'Payer Phone', 'type' => 'string', 'required' => true],
                        ['key' => 'mpesa_account', 'label' => 'Account / Reference', 'type' => 'string', 'required' => false],
                        ['key' => 'mpesa_amount', 'label' => 'Amount Received', 'type' => 'number', 'required' => false],
                        ['key' => 'paybill_number', 'label' => 'Paybill Number', 'type' => 'string', 'required' => false],
                    ],
                ],
            ],
            [
                'code' => 'BANK_TRANSFER',
                'name' => 'Bank Transfer',
                'icon' => '🏦',
                'is_active' => true,
                'config' => [
                    'fields' => [
                        ['key' => 'bank_name', 'label' => 'Bank Name', 'type' => 'string', 'required' => true],
                        ['key' => 'account_number', 'label' => 'Account Number', 'type' => 'string', 'required' => true],
                        ['key' => 'account_name', 'label' => 'Account Name', 'type' => 'string', 'required' => true],
                        ['key' => 'branch', 'label' => 'Branch', 'type' => 'string', 'required' => false],
                        ['key' => 'swift_code', 'label' => 'SWIFT Code', 'type' => 'string', 'required' => false],
                        ['key' => 'bank_reference', 'label' => 'Bank Reference', 'type' => 'string', 'required' => true],
                        ['key' => 'transaction_date', 'label' => 'Transaction Date', 'type' => 'date', 'required' => true],
                        ['key' => 'amount_sent', 'label' => 'Amount Sent', 'type' => 'number', 'required' => false],
                    ],
                ],
            ],
            [
                'code' => 'CHEQUE',
                'name' => 'Cheque',
                'icon' => '🧾',
                'is_active' => true,
                'config' => [
                    'fields' => [
                        ['key' => 'cheque_number', 'label' => 'Cheque Number', 'type' => 'string', 'required' => true],
                        ['key' => 'cheque_bank', 'label' => 'Bank', 'type' => 'string', 'required' => true],
                        ['key' => 'cheque_date', 'label' => 'Cheque Date', 'type' => 'date', 'required' => true],
                        ['key' => 'cheque_amount', 'label' => 'Cheque Amount', 'type' => 'number', 'required' => true],
                        ['key' => 'payable_to', 'label' => 'Payable To', 'type' => 'string', 'required' => true],
                        ['key' => 'clearance_date', 'label' => 'Clearance Date', 'type' => 'date', 'required' => false],
                    ],
                ],
            ],
            [
                'code' => 'CASH',
                'name' => 'Cash',
                'icon' => '💵',
                'is_active' => true,
                'config' => [
                    'fields' => [
                        ['key' => 'cash_receipt_no', 'label' => 'Receipt Number', 'type' => 'string', 'required' => true],
                        ['key' => 'received_by', 'label' => 'Received By', 'type' => 'string', 'required' => true],
                        ['key' => 'cashier_name', 'label' => 'Cashier Name', 'type' => 'string', 'required' => false],
                        ['key' => 'location', 'label' => 'Location', 'type' => 'string', 'required' => false],
                        ['key' => 'amount_tendered', 'label' => 'Amount Tendered', 'type' => 'number', 'required' => false],
                        ['key' => 'change_given', 'label' => 'Change Given', 'type' => 'number', 'required' => false],
                    ],
                ],
            ],
        ];

        foreach ($methods as $method) {
            PaymentMethod::updateOrCreate(
                ['code' => $method['code']],
                $method,
            );
        }
    }
}