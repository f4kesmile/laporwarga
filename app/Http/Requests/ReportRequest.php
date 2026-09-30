<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/** Validasi form buat/ubah laporan oleh warga. */
class ReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // otorisasi ditangani ReportPolicy di controller
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'min:5', 'max:150'],
            'content' => ['required', 'string', 'min:15', 'max:3000'],
            'location' => ['nullable', 'string', 'max:150'],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'], // maks. 2 MB
            'remove_photo' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'title' => 'judul',
            'content' => 'isi laporan',
            'location' => 'lokasi',
            'photo' => 'foto',
        ];
    }
}
