<?php

namespace App\Http\Resources;

use App\Models\Report;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

/**
 * Data laporan untuk halaman React. Kontak pelapor hanya disertakan untuk admin.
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

        return [
            'id' => $this->id,
            'title' => $this->title,
            'excerpt' => Str::limit($this->content, 140),
            'content' => $this->content,
            'location' => $this->location,
            'photo_url' => $this->photo_url,
            'status' => $this->status->value,
            'urgency' => $this->urgency?->value,
            'ai_status' => $this->ai_status->value,
            'ai_summary' => $this->ai_summary,
            'ai_analyzed_at' => $this->ai_analyzed_at?->toIso8601String(),
            'created_at' => $this->created_at->toIso8601String(),
            'updated_at' => $this->updated_at->toIso8601String(),
            'resolved_at' => $this->resolved_at?->toIso8601String(),
            'can' => [
                'update' => (bool) $viewer?->can('update', $this->resource),
                'delete' => (bool) $viewer?->can('delete', $this->resource),
            ],
            'category' => $this->whenLoaded('category', fn () => $this->category ? [
                'id' => $this->category->id,
                'name' => $this->category->name,
            ] : null),
            'user' => $this->whenLoaded('user', fn () => [
                'id' => $this->user->id,
                'name' => $this->user->name,
                'email' => $this->when($viewer?->isAdmin(), $this->user->email),
                'phone' => $this->when($viewer?->isAdmin(), $this->user->phone),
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
}
