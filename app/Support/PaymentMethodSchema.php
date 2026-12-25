<?php

declare(strict_types=1);

namespace App\Support;

class PaymentMethodSchema
{
    /**
     * @return array<string, array{label: string, keys: array<string, array{label: string, required?: bool, sensitive?: bool, options?: array<int, string>, default?: string}>}>
     */
    public static function all(): array
    {
        return [
            'mpesa_paybill' => [
                'label' => 'M-Pesa Paybill',
                'keys' => [
                    'shortcode' => ['label' => 'Paybill Number', 'required' => true],
                    'consumer_key' => ['label' => 'Consumer Key', 'required' => true, 'sensitive' => true],
                    'consumer_secret' => ['label' => 'Consumer Secret', 'required' => true, 'sensitive' => true],
                    'passkey' => ['label' => 'Passkey', 'required' => true, 'sensitive' => true],
                    'callback_url' => ['label' => 'Callback URL', 'required' => true],
                    'environment' => ['label' => 'Environment', 'required' => true, 'options' => ['sandbox', 'production'], 'default' => 'sandbox'],
                ],
            ],
            'mpesa_till' => [
                'label' => 'M-Pesa Till (Buy Goods)',
                'keys' => [
                    'shortcode' => ['label' => 'Till Number', 'required' => true],
                    'consumer_key' => ['label' => 'Consumer Key', 'required' => true, 'sensitive' => true],
                    'consumer_secret' => ['label' => 'Consumer Secret', 'required' => true, 'sensitive' => true],
                    'passkey' => ['label' => 'Passkey', 'required' => true, 'sensitive' => true],
                    'callback_url' => ['label' => 'Callback URL', 'required' => true],
                    'environment' => ['label' => 'Environment', 'required' => true, 'options' => ['sandbox', 'production'], 'default' => 'sandbox'],
                ],
            ],
            'bank_manual' => [
                'label' => 'Bank Transfer',
                'keys' => [
                    'bank_name' => ['label' => 'Bank Name', 'required' => true],
                    'account_number' => ['label' => 'Account Number', 'required' => true],
                    'account_name' => ['label' => 'Account Name', 'required' => true],
                    'branch' => ['label' => 'Branch', 'required' => false],
                ],
            ],
            'pesapal' => [
                'label' => 'Pesapal',
                'keys' => [
                    'consumer_key' => ['label' => 'Consumer Key', 'required' => true, 'sensitive' => true],
                    'consumer_secret' => ['label' => 'Consumer Secret', 'required' => true, 'sensitive' => true],
                    'callback_url' => ['label' => 'Callback URL', 'required' => true],
                ],
            ],
            'cash' => [
                'label' => 'Cash',
                'keys' => [],
            ],
            'cheque' => [
                'label' => 'Cheque',
                'keys' => [],
            ],
            'card' => [
                'label' => 'Card',
                'keys' => [
                    'processor' => ['label' => 'Processor', 'required' => true],
                    'merchant_id' => ['label' => 'Merchant ID', 'required' => true],
                    'api_key' => ['label' => 'API Key', 'required' => true, 'sensitive' => true],
                ],
            ],
            'other' => [
                'label' => 'Other',
                'keys' => [],
            ],
        ];
    }

    /**
     * @return array<int, string>
     */
    public static function types(): array
    {
        return array_keys(self::all());
    }

    /**
     * @return array{label: string, keys: array<string, array<string, mixed>>}
     */
    public static function for(string $type): array
    {
        $all = self::all();
        return $all[$type] ?? ['label' => $type, 'keys' => []];
    }

    /**
     * @return array<int, array{value: string, label: string, keys: array<string, array<string, mixed>>}>
     */
    public static function options(): array
    {
        return array_map(
            fn(string $type) => [
                'value' => $type,
                'label' => self::all()[$type]['label'],
                'keys' => self::for($type)['keys'],
            ],
            self::types()
        );
    }
}