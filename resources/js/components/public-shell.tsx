import { Wordmark } from '@/components/ui/misc';
import type { SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

/** Kaki halaman publik: nama wilayah, tautan penting, dan kredit foto serta peta. */
export function PublicFooter({ children }: { children?: ReactNode }) {
    const { region } = usePage<SharedData>().props;
    const place = [region.district, region.city, region.province].filter(Boolean).join(', ');

    return (
        <footer className="border-t border-line">
            <div className="mx-auto grid grid-cols-1 max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
                <div>
                    <Wordmark region={region.name} />
                    <p className="mt-5 max-w-[42ch] text-[15px] leading-relaxed text-ink-2">
                        Layanan pengaduan warga {region.name}
                        {place && `, ${place}`}. Laporkan masalah lingkungan, pantau penanganannya, dan lihat hasilnya.
                    </p>
                </div>

                <nav aria-label="Tautan" className="text-[15px] font-semibold">
                    <Link href={route('map')} className="flex min-h-11 items-center text-ink-2 hover:text-ink">
                        Peta laporan
                    </Link>
                    <Link href={route('login')} className="flex min-h-11 items-center text-ink-2 hover:text-ink">
                        Masuk
                    </Link>
                    <Link href={route('register')} className="flex min-h-11 items-center text-ink-2 hover:text-ink">
                        Daftar akun
                    </Link>
                </nav>

                <div className="text-[14px] leading-relaxed text-mute">
                    {children}
                    <p>
                        Foto ilustrasi dari{' '}
                        <a href="https://unsplash.com" className="link" target="_blank" rel="noreferrer">
                            Unsplash
                        </a>
                        . Peta © kontributor OpenStreetMap.
                    </p>
                    <p className="mt-2">© {new Date().getFullYear()} LaporWarga</p>
                </div>
            </div>
        </footer>
    );
}
