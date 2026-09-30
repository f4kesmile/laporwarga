<?php

namespace App\Http\Requests\Admin;

use App\Enums\ReportStatus;
use App\Enums\Urgency;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Validasi form tindak lanjut laporan oleh admin. */
class UpdateReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('manage', $this->route('report'));
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'status' => ['required', Rule::enum(ReportStatus::class)],
            'category_id' => ['nullable', 'exists:categories,id'],
            'urgency' => ['nullable', Rule::enum(Urgency::class)],
            'message' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'category_id' => 'kategori',
            'urgency' => 'urgensi',
            'message' => 'tanggapan',
        ];
    }
}
