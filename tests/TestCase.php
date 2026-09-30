<?php

namespace Tests;

use Database\Seeders\CategorySeeder;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // Tes tidak membutuhkan hasil build Vite
        $this->withoutVite();
    }

    /** Isi 6 kategori standar (dipakai AI & factory laporan). */
    protected function seedCategories(): void
    {
        $this->seed(CategorySeeder::class);
    }
}
