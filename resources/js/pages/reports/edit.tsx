import { ReportForm } from '@/components/report-form';
import { PageHeader } from '@/components/ui/misc';
import { ticket } from '@/lib/utils';
import type { Report } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { CaretLeft } from '@phosphor-icons/react';

export default function ReportsEdit({ report }: { report: Report }) {
    return (
        <>
            <Head title={`Ubah ${report.title}`} />
            <Link href={route('reports.show', report.id)} className="mb-5 inline-flex min-h-10 items-center gap-1 text-[16px] font-semibold text-accent-text hover:underline">
                <CaretLeft className="size-5" /> Kembali ke detail
            </Link>
            <PageHeader title={`Perbarui laporan ${ticket(report.id)}`} className="mb-6" />
            <ReportForm report={report} />
        </>
    );
}
