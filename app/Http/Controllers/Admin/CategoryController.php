<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CategoryRequest;
use App\Models\Category;
use App\Models\Report;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Kelola kategori laporan dari panel admin.
 * Deskripsi kategori ikut dikirim ke AI sebagai petunjuk klasifikasi.
 */
class CategoryController extends Controller
{
    /** Kategori cadangan: tidak bisa dihapus dan menampung laporan dari kategori yang dihapus. */
    public const FALLBACK = 'lainnya';

    public function index(): Response
    {
        return Inertia::render('admin/categories/index', [
            'categories' => Category::withCount('reports')
                ->orderByRaw('slug = ?', [self::FALLBACK]) // "Lainnya" selalu paling bawah
                ->orderBy('name')
                ->get()
                ->map(fn (Category $category) => [
                    'id' => $category->id,
                    'name' => $category->name,
                    'description' => $category->description,
                    'slug' => $category->slug,
                    'priority_weight' => $category->priority_weight,
                    'reports_count' => $category->reports_count,
                    'is_fallback' => $category->slug === self::FALLBACK,
                ]),
        ]);
    }

    public function store(CategoryRequest $request): RedirectResponse
    {
        $category = Category::create($this->payload($request));

        return back()->with('success', "Kategori \"{$category->name}\" ditambahkan.");
    }

    public function update(CategoryRequest $request, Category $category): RedirectResponse
    {
        $category->update($this->payload($request));

        return back()->with('success', 'Perubahan kategori tersimpan.');
    }

    /**
     * @return array<string, mixed>
     */
    private function payload(CategoryRequest $request): array
    {
        $data = $request->validated();
        $data['priority_weight'] = (int) ($data['priority_weight'] ?? 0);

        return $data;
    }

    public function destroy(Category $category): RedirectResponse
    {
        if ($category->slug === self::FALLBACK) {
            return back()->with('warning', 'Kategori "Lainnya" dipakai sebagai cadangan AI dan tidak bisa dihapus.');
        }

        $moved = DB::transaction(function () use ($category) {
            $fallback = Category::firstOrCreate(['slug' => self::FALLBACK], ['name' => 'Lainnya']);
            $moved = Report::where('category_id', $category->id)->update(['category_id' => $fallback->id]);
            $category->delete();

            return $moved;
        });

        return back()->with('success', $moved > 0
            ? "Kategori dihapus. {$moved} laporan dipindah ke \"Lainnya\"."
            : 'Kategori dihapus.');
    }
}
