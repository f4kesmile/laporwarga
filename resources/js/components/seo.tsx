import { Head } from '@inertiajs/react';

/**
 * Judul dan deskripsi halaman publik untuk mesin pencari dan pratinjau tautan (Open Graph, Twitter).
 * Menimpa nilai bawaan di app.blade.php lewat `head-key`, jadi tidak ada tag ganda.
 */
export function Seo({ title, description }: { title: string; description: string }) {
    return (
        <Head title={title}>
            <meta head-key="description" name="description" content={description} />
            <meta head-key="og:title" property="og:title" content={title} />
            <meta head-key="og:description" property="og:description" content={description} />
            <meta head-key="twitter:title" name="twitter:title" content={title} />
            <meta head-key="twitter:description" name="twitter:description" content={description} />
        </Head>
    );
}
