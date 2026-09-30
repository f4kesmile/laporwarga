import { ReportForm } from '@/components/report-form';
import { PageHeader } from '@/components/ui/misc';
import { Head, Link } from '@inertiajs/react';
import { ChevronLeft } from 'lucide-react';

export default function ReportsCreate() {
    return (
        <>
            <Head title="Buat laporan" />
            <Link href={route('reports.index')} className="mb-5 inline-flex min-h-10 items-center gap-1 text-[16px] font-semibold text-accent-text hover:underline">
                <ChevronLeft className="size-5" /> Karcis saya
            </Link>
            <PageHeader
                title="Apa yang perlu diperbaiki?"
                description="Cukup dua isian wajib: judul dan cerita singkat. Sisanya biar AI dan petugas yang memilah."
                className="mb-6"
            />
            <ReportForm />
        </>
    );
}
