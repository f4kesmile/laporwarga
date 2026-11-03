<?php

namespace App\Http\Resources;

use App\Models\Report;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

/**
 * Data laporan untuk halaman React. Kontak pelapor dan rincian skor hanya untuk staf kelurahan.
 *
 * @mixin Report
 */
class ReportResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $viewer = $request->user();
        $isStaff = (bool) $viewer?->isStaff();

        return [
            'id' => $this->id,
            'title' => $this->title,
            'excerpt' => Str::limit($this->content, 140),
            'content' => $this->content,
            'location' => $this->location,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'location_source' => $this->location_source?->value,
            'photo_url' => $this->photo_url,
            'status' => $this->status->value,
            'urgency' => $this->urgency?->value,
            'ai_status' => $this->ai_status->value,
            'ai_summary' => $this->ai_summary,
            'ai_analyzed_at' => $this->ai_analyzed_at?->toIso8601String(),
            'created_at' => $this->created_at->toIso8601String(),
            'updated_at' => $this->updated_at->toIso8601String(),
            'resolved_at' => $this->resolved_at?->toIso8601String(),
            'reopened_count' => $this->reopened_count,
            'urgency_locked' => $this->when($isStaff, $this->urgency_locked),
            'priority' => $this->when($isStaff && $this->priority_score !== null, fn () => [
                'score' => $this->priority_score,
                'parts' => $this->priority_breakdown['parts'] ?? null,
                'reasons' => $this->priority_breakdown['reasons'] ?? [],
                'detail' => $this->priority_breakdown['detail'] ?? null,
            ]),
            'assigned_at' => $this->assigned_at?->toIso8601String(),
            'due_at' => $this->due_at?->toIso8601String(),
            'sla' => $this->slaState(),
            'resolution' => $this->when($this->resolved_at !== null || $this->resolution_note !== null, fn () => [
                'note' => $this->resolution_note,
                'photo_url' => $this->resolution_photo_url,
                'confirmation' => $this->citizen_confirmation,
                'confirmed_at' => $this->confirmed_at?->toIso8601String(),
                'awaiting' => $this->awaitingConfirmation(),
            ]),
            'supports_count' => $this->whenCounted('supporters'),
            'i_supported' => $this->when($this->resource->offsetExists('i_supported'), fn () => (bool) $this->resource->getAttribute('i_supported')),
            'can' => [
                'update' => (bool) $viewer?->can('update', $this->resource),
                'delete' => (bool) $viewer?->can('delete', $this->resource),
                'confirm' => (bool) $viewer?->can('confirm', $this->resource),
                'support' => (bool) $viewer?->can('support', $this->resource),
                'work' => (bool) $viewer?->can('work', $this->resource),
                'manage' => (bool) $viewer?->can('manage', $this->resource),
            ],
            'category' => $this->whenLoaded('category', fn () => $this->category ? [
                'id' => $this->category->id,
                'name' => $this->category->name,
                'slug' => $this->category->slug,
            ] : null),
            'assignee' => $this->whenLoaded('assignee', fn () => $this->assignee ? [
                'id' => $this->assignee->id,
                'name' => $this->assignee->name,
                'phone' => $this->when($isStaff, $this->assignee->phone),
            ] : null),
            'user' => $this->whenLoaded('user', fn () => [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'email' => $this->when($isStaff, $this->user->email),
                'phone' => $this->when($isStaff, $this->user->phone),
            ]),
            'responses' => $this->whenLoaded('responses', fn () => $this->responses->map(fn ($response) => [
                'id' => $response->id,
                'message' => $response->message,
                'author' => $response->user?->name ?? 'Petugas',
                'created_at' => $response->created_at->toIso8601String(),
            ])),
            'histories' => $this->whenLoaded('statusHistories', fn () => $this->statusHistories->map(fn ($history) => [
                'id' => $history->id,
                'from' => $history->from_status?->value,
                'to' => $history->to_status->value,
                'actor' => $history->user?->name,
                'created_at' => $history->created_at->toIso8601String(),
            ])),
        ];
    }

    /**
     * Keadaan batas waktu penanganan: ok, warning (>= 75%), overdue (lewat batas), atau null bila belum ditugaskan.
     *
     * @return array{state: string, percent: int, due_at: string}|null
     */
    private function slaState(): ?array
    {
        if ($this->due_at === null || $this->assigned_at === null) {
            return null;
        }

        $total = max(1, $this->assigned_at->diffInSeconds($this->due_at));
        $end = $this->resolved_at ?? now();
        $percent = (int) round(min(999, $this->assigned_at->diffInSeconds($end) / $total * 100));

        $state = match (true) {
            ! $this->isOpen() => 'done',
            $percent >= 100 => 'overdue',
            $percent >= 75 => 'warning',
            default => 'ok',
        };

        return ['state' => $state, 'percent' => $percent, 'due_at' => $this->due_at->toIso8601String()];
    }
}
