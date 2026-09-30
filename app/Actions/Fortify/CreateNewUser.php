<?php

namespace App\Actions\Fortify;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Laravel\Fortify\Contracts\CreatesNewUsers;

/** Registrasi akun warga. Akun admin dibuat lewat seeder atau halaman Pengguna di panel admin. */
class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules;

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, string>  $input
     *
     * @throws ValidationException
     */
    public function create(array $input): User
    {
        Validator::make($input, [
            'name' => ['required', 'string', 'max:100'],
            'email' => [
                'required',
                'string',
                'email',
                'max:150',
                Rule::unique(User::class),
            ],
            'phone' => ['nullable', 'string', 'regex:/^(\+62|62|0)8[0-9]{7,12}$/'],
            'password' => $this->passwordRules(),
        ], [
            'phone.regex' => 'Format No. HP tidak valid. Contoh: 081234567890.',
        ], [
            'name' => 'nama lengkap',
            'phone' => 'No. HP',
        ])->validate();

        return User::forceCreate([
            'name' => $input['name'],
            'email' => $input['email'],
            'phone' => $input['phone'] ?? null,
            'password' => $input['password'], // di-hash otomatis oleh cast 'hashed'
            'role' => UserRole::Warga,
        ]);
    }
}
