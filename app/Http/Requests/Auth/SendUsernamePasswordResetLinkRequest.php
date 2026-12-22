<?php

namespace App\Http\Requests\Auth;

use App\Models\User;
use Illuminate\Validation\Rule;
use Laravel\Fortify\Http\Requests\SendPasswordResetLinkRequest;

class SendUsernamePasswordResetLinkRequest extends SendPasswordResetLinkRequest
{
    protected function prepareForValidation(): void
    {
        $username = trim((string) $this->input('username'));

        $user = User::where('username', $username)->first();

        $this->merge([
            'username' => $username,
            'email' => $user?->email,
        ]);
    }

    public function rules()
    {
        return [
            'username' => [
                'required',
                'string',
                'max:255',
                Rule::exists('users', 'username'),
            ],
        ];
    }
}
