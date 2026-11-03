import { ReportForm } from '@/components/report-form';
import { PageHeader } from '@/components/ui/misc';
import { Head, Link } from '@inertiajs/react';
import { CaretLeft } from '@phosphor-icons/react';

export default function ReportsCreate() {
    return (
        <>
            <Head title="Buat laporan" />
            <Link href={route('reports.index')} className="mb-5 inline-flex min-h-10 items-center gap-1 text-[16px] font-semibold text-accent-text hover:underline">
                <CaretLeft className="size-5" /> Laporan saya
            </Link>
            <PageHeader
                title="Apa yang perlu diperbaiki?"
                description="Cukup ceritakan masalahnya. Lokasi dan foto membantu."
                className="mb-6"
            />
            <ReportForm />
        </>
    );
}
