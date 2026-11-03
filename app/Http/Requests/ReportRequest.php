<?php

namespace App\Http\Requests;

use App\Enums\LocationSource;
use App\Models\Region;
use App\Support\Geo;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class ReportRequest extends FormRequest
{
    /** Titik laporan harus berada di sekitar wilayah layanan. */
    private const MAX_DISTANCE_KM = 30;

    public function authorize(): bool
    {
        return true;
    }

    /** Judul boleh dikosongkan: diambil dari kalimat pertama cerita warga. */
    protected function prepareForValidation(): void
    {
        if (blank($this->input('title')) && is_string($this->input('content')) && filled($this->input('content'))) {
            $firstSentence = Str::of($this->input('content'))->squish()->before('. ')->before('? ')->before('! ')->toString();

            $this->merge(['title' => Str::limit($firstSentence, 80, '…')]);
        }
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
            'latitude' => ['nullable', 'numeric', 'between:-90,90', 'required_with:longitude'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180', 'required_with:latitude'],
            'location_source' => ['nullable', Rule::enum(LocationSource::class)],
            'photo' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'remove_photo' => ['sometimes', 'boolean'],
        ];
    }

    public function after(): array
    {
        return [function (Validator $validator) {
            if ($validator->errors()->isNotEmpty() || ! $this->filled('latitude')) {
                return;
            }

            $region = Region::current();
            $distance = Geo::distance($region->latitude, $region->longitude, (float) $this->input('latitude'), (float) $this->input('longitude'));

            if ($distance > self::MAX_DISTANCE_KM * 1000) {
                $validator->errors()->add('latitude', "Titik ini jauh di luar wilayah {$region->name}. Geser pin ke lokasi masalah.");
            }
        }];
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
            'latitude' => 'titik lokasi',
            'longitude' => 'titik lokasi',
            'photo' => 'foto',
        ];
    }
}
