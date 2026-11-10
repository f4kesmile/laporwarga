<?php

return [
    // Kunci API diambil dari file .env, JANGAN ditulis langsung di kode.
    'gemini' => [
        'key' => env('GEMINI_API_KEY'),
        'model' => env('GEMINI_MODEL', 'gemini-3.5-flash-lite'),
    ],

    // Batas waktu tunggu jawaban AI (detik). Lewat dari ini, laporan tetap tersimpan.
    'timeout' => (int) env('AI_TIMEOUT', 15),
];
