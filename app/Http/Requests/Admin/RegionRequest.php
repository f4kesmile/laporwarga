<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/** Validasi pengaturan wilayah layanan (nama, titik pusat peta, dan batas waktu SLA). */
class RegionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->isAdmin();
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:3', 'max:100'],
            'type' => ['required', Rule::in(['kelurahan', 'desa'])],
            'district' => ['nullable', 'string', 'max:100'],
            'city' => ['nullable', 'string', 'max:100'],
            'province' => ['nullable', 'string', 'max:100'],
            'latitude' => ['required', 'numeric', 'between:-11,6.5'],
            'longitude' => ['required', 'numeric', 'between:94,141.5'],
            'zoom' => ['required', 'integer', 'between:10,18'],
            'sla_tinggi_hours' => ['required', 'integer', 'between:1,720'],
            'sla_sedang_hours' => ['required', 'integer', 'between:1,2160'],
            'sla_rendah_hours' => ['required', 'integer', 'between:1,4320'],
        ];
    }

    /** Urgensi yang lebih tinggi tidak boleh punya batas waktu lebih lama daripada yang lebih rendah. */
    public function after(): array
    {
        return [function (Validator $validator) {
            if ($validator->errors()->hasAny(['sla_tinggi_hours', 'sla_sedang_hours', 'sla_rendah_hours'])) {
                return;
            }

            if ((int) $this->input('sla_tinggi_hours') > (int) $this->input('sla_sedang_hours')) {
                $validator->errors()->add('sla_tinggi_hours', 'Batas waktu urgensi tinggi tidak boleh lebih lama dari urgensi sedang.');
            }

            if ((int) $this->input('sla_sedang_hours') > (int) $this->input('sla_rendah_hours')) {
                $validator->errors()->add('sla_sedang_hours', 'Batas waktu urgensi sedang tidak boleh lebih lama dari urgensi rendah.');
            }
        }];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'latitude.between' => 'Titik pusat harus berada di wilayah Indonesia.',
            'longitude.between' => 'Titik pusat harus berada di wilayah Indonesia.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'name' => 'nama wilayah',
            'type' => 'jenis wilayah',
            'district' => 'kecamatan',
            'city' => 'kota/kabupaten',
            'province' => 'provinsi',
            'latitude' => 'titik pusat',
            'longitude' => 'titik pusat',
            'zoom' => 'zoom peta',
            'sla_tinggi_hours' => 'batas waktu urgensi tinggi',
            'sla_sedang_hours' => 'batas waktu urgensi sedang',
            'sla_rendah_hours' => 'batas waktu urgensi rendah',
        ];
    }
}
