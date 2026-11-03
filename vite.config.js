import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import laravel from "laravel-vite-plugin";
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
    plugins: [
        laravel({
            input: ["resources/css/app.css", "resources/js/app.tsx"],
            refresh: true,
        }),
        react(),
        tailwindcss(),
        VitePWA({
            registerType: "autoUpdate",
            injectRegister: null,
            outDir: "public",
            base: "/",
            scope: "/",
            buildBase: "/build/",
            includeAssets: [],
            manifest: {
                id: "/",
                name: "LaporWarga — Pengaduan Warga",
                short_name: "LaporWarga",
                description:
                    "Laporkan masalah di lingkunganmu. AI memilah, petugas menindaklanjuti.",
                lang: "id",
                start_url: "/dashboard",
                scope: "/",
                display: "standalone",
                orientation: "portrait",
                background_color: "#FFFFFF",
                theme_color: "#0B4EA2",
                categories: ["government", "utilities"],
                icons: [
                    {
                        src: "/icons/icon-192.png",
                        sizes: "192x192",
                        type: "image/png",
                    },
                    {
                        src: "/icons/icon-512.png",
                        sizes: "512x512",
                        type: "image/png",
                    },
                    {
                        src: "/icons/icon-maskable-512.png",
                        sizes: "512x512",
                        type: "image/png",
                        purpose: "maskable",
                    },
                ],
                shortcuts: [
                    {
                        name: "Buat laporan",
                        url: "/laporan/buat",
                        icons: [
                            { src: "/icons/icon-192.png", sizes: "192x192" },
                        ],
                    },
                    {
                        name: "Laporan saya",
                        url: "/laporan",
                        icons: [
                            { src: "/icons/icon-192.png", sizes: "192x192" },
                        ],
                    },
                ],
            },
            workbox: {
                globDirectory: "public",
                globPatterns: [
                    "build/assets/**/*.{js,css,woff2}",
                    "icons/*.png",
                    "favicon.svg",
                ],
                importScripts: ["/push-sw.js"],
                navigateFallback: null,
                cleanupOutdatedCaches: true,
                additionalManifestEntries: [
                    { url: "/offline", revision: String(Date.now()) },
                ],
                runtimeCaching: [
                    {
                        urlPattern: ({ request }) =>
                            request.mode === "navigate",
                        handler: "NetworkOnly",
                        options: {
                            precacheFallback: { fallbackURL: "/offline" },
                        },
                    },
                    {
                        urlPattern: ({ url }) =>
                            url.pathname.startsWith("/storage/reports/"),
                        handler: "CacheFirst",
                        options: {
                            cacheName: "report-photos",
                            expiration: {
                                maxEntries: 80,
                                maxAgeSeconds: 60 * 60 * 24 * 14,
                            },
                        },
                    },
                ],
            },
            devOptions: { enabled: false },
        }),
    ],
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./resources/js", import.meta.url)),
        },
    },
    server: {
        watch: {
            ignored: ["**/storage/framework/views/**"],
        },
    },
});
