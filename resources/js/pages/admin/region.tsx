import { LocationPicker, type PickedLocation } from '@/components/map/location-picker';
import { WilayahPicker } from '@/components/wilayah-picker';
import { Button } from '@/components/ui/button';
import { Field, Input, Segmented, Select } from '@/components/ui/field';
import { ConfirmDialog, PageHeader } from '@/components/ui/misc';
import { cn, plainRegionName } from '@/lib/utils';
import type { FacilityType, Option } from '@/types';
import { Accordion } from '@heroui/react';
import { Head, router, useForm } from '@inertiajs/react';
import { CloudArrowDown, Plus, Trash } from '@phosphor-icons/react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';

interface RegionData {
    id: number;
    name: string;
    type: 'kelurahan' | 'desa';
    district: string | null;
    city: string | null;
    province: string | null;
    latitude: number;
    longitude: number;
    zoom: number;
    sla_tinggi_hours: number;
    sla_sedang_hours: number;
    sla_rendah_hours: number;
}

interface FacilityRow {
    id: number;
    name: string;
    type: FacilityType;
    latitude: number;
    longitude: number;
    source: 'osm' | 'manual';
}

/** Satu bagian pengaturan yang bisa dilipat: judul + ringkasan satu baris, isi muncul saat dibuka. */
function Part({ id, title, summary, children }: { id: string; title: string; summary: ReactNode; children: ReactNode }) {
    return (
        <Accordion.Item id={id} className="rounded-3xl border border-line bg-surface">
            <Accordion.Heading level={2}>
                <Accordion.Trigger className="min-h-16 gap-3 px-5 py-4 text-left sm:px-6">
                    <span className="min-w-0 flex-1">
                        <span className="block text-[18px] font-bold">{title}</span>
                        <span className="mt-0.5 block truncate text-[14px] font-normal text-mute">{summary}</span>
                    </span>
                    <Accordion.Indicator />
                </Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Panel>
                <Accordion.Body className="px-5 pb-6 sm:px-6">{children}</Accordion.Body>
            </Accordion.Panel>
        </Accordion.Item>
    );
}

export default function AdminRegion({ region, facilities, facilityTypes }: { region: RegionData; facilities: FacilityRow[]; facilityTypes: Option<FacilityType>[] }) {
    const form = useForm({
        name: region.name,
        type: region.type,
        district: region.district ?? '',
        city: region.city ?? '',
        province: region.province ?? '',
        latitude: region.latitude as number | string,
        longitude: region.longitude as number | string,
        zoom: String(region.zoom),
        sla_tinggi_hours: String(region.sla_tinggi_hours),
        sla_sedang_hours: String(region.sla_sedang_hours),
        sla_rendah_hours: String(region.sla_rendah_hours),
    });

    const [open, setOpen] = useState<Set<string | number>>(new Set(['wilayah']));

    // Bagian yang berisi isian bermasalah dibuka otomatis
    useEffect(() => {
        const keys = Object.keys(form.errors);
        if (keys.length === 0) return;
        const next = new Set(open);
        if (keys.some((key) => ['name', 'type', 'district', 'city', 'province'].includes(key))) next.add('wilayah');
        if (keys.some((key) => ['latitude', 'longitude', 'zoom'].includes(key))) next.add('peta');
        if (keys.some((key) => key.startsWith('sla_'))) next.add('sla');
        setOpen(next);
    }, [form.errors]); // eslint-disable-line react-hooks/exhaustive-deps

    const center: PickedLocation = { latitude: Number(form.data.latitude), longitude: Number(form.data.longitude), source: 'pin' };

    const save = (e: FormEvent) => {
        e.preventDefault();
        form.put(route('admin.region.update'), { preserveScroll: true });
    };

    // ---- Fasilitas ----
    const facility = useForm({ name: '', type: 'sekolah' as FacilityType, latitude: null as number | null, longitude: null as number | null });
    const [syncing, setSyncing] = useState(false);
    const [removing, setRemoving] = useState<FacilityRow | null>(null);
    const typeLabel = (type: FacilityType) => facilityTypes.find((option) => option.value === type)?.label ?? type;

    const addFacility = (e?: FormEvent) => {
        e?.preventDefault();
        facility.post(route('admin.region.facilities.store'), { preserveScroll: true, onSuccess: () => facility.reset('name', 'latitude', 'longitude') });
    };

    const sync = () =>
        router.post(route('admin.region.facilities.sync'), {}, { preserveScroll: true, onStart: () => setSyncing(true), onFinish: () => setSyncing(false) });

    const picked: PickedLocation | null =
        facility.data.latitude !== null && facility.data.longitude !== null
            ? { latitude: facility.data.latitude, longitude: facility.data.longitude, source: 'pin' }
            : null;

    const slaFields = [
        { key: 'sla_tinggi_hours', label: 'Urgensi tinggi', hint: 'Disarankan 24 jam' },
        { key: 'sla_sedang_hours', label: 'Urgensi sedang', hint: 'Disarankan 72 jam (3 hari)' },
        { key: 'sla_rendah_hours', label: 'Urgensi rendah', hint: 'Disarankan 168 jam (7 hari)' },
    ] as const;

    return (
        <>
            <Head title="Pengaturan wilayah" />

            <PageHeader
                title="Pengaturan wilayah"
                description="Pilih wilayah, atur batas waktu, dan cek fasilitas penting."
            />

            <form onSubmit={save} className="mt-6">
                <Accordion allowsMultipleExpanded expandedKeys={open} onExpandedChange={setOpen} className="space-y-3">
                    <Part id="wilayah" title="Wilayah layanan" summary={`${form.data.name}${form.data.city ? `, ${form.data.city}` : ''}`}>
                    <div className="mb-5 rounded-2xl bg-paper-2 px-4 py-3 text-[15px]">
                        <span className="text-mute">Saat ini: </span>
                        <strong className="font-semibold text-ink">{plainRegionName(form.data.name)}</strong>
                        <span className="text-ink-2">{[form.data.district, form.data.city, form.data.province].filter(Boolean).map((part) => `, ${part}`).join('')}</span>
                    </div>

                    <WilayahPicker
                        onResolved={(value) =>
                            form.setData((data) => ({
                                ...data,
                                name: value.name,
                                type: value.type,
                                district: value.district,
                                city: value.city,
                                province: value.province,
                                latitude: value.latitude ?? data.latitude,
                                longitude: value.longitude ?? data.longitude,
                            }))
                        }
                    />

                    <div className="mt-6 grid grid-cols-1 gap-6 border-t border-line pt-6 sm:grid-cols-2">
                        <Field label="Nama yang tampil" error={form.errors.name} hint="Terisi otomatis; ubah bila ingin nama lain.">
                            {(f) => <Input {...f} required maxLength={100} value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />}
                        </Field>
                        <div className="space-y-2">
                            <p className="text-[15px] font-semibold">Jenis wilayah</p>
                            <Segmented label="Jenis wilayah"
                                name="type"
                                value={form.data.type}
                                onChange={(value) => form.setData('type', value)}
                                options={[
                                    { value: 'kelurahan', label: 'Kelurahan' },
                                    { value: 'desa', label: 'Desa' },
                                ]}
                            />
                        </div>
                    </div>
                    </Part>

                    <Part id="peta" title="Titik pusat peta" summary={`${Number(form.data.latitude).toFixed(4)}, ${Number(form.data.longitude).toFixed(4)} · zoom ${form.data.zoom}`}>
                    <LocationPicker
                        region={{ latitude: center.latitude, longitude: center.longitude, zoom: Number(form.data.zoom) || 15, name: form.data.name || 'wilayah ini' }}
                        value={center}
                        onChange={(value) => {
                            if (value) {
                                form.setData((data) => ({ ...data, latitude: Number(value.latitude.toFixed(7)), longitude: Number(value.longitude.toFixed(7)) }));
                            }
                        }}
                        hint="Ketuk peta atau pakai lokasi Anda, lalu geser pin bila perlu."
                        clearable={false}
                    />
                    {(form.errors.latitude || form.errors.longitude) && (
                        <p role="alert" className="mt-2 text-[14px] font-semibold text-signal">
                            {form.errors.latitude ?? form.errors.longitude}
                        </p>
                    )}

                    <div className="mt-5 max-w-xs">
                        <Field label="Perbesaran awal peta" error={form.errors.zoom} hint="Makin besar angkanya, makin dekat. 15 cocok untuk satu kelurahan.">
                            {(f) => (
                                <Select {...f} value={form.data.zoom} onChange={(e) => form.setData('zoom', e.target.value)}>
                                    {[13, 14, 15, 16, 17].map((zoom) => (
                                        <option key={zoom} value={zoom}>
                                            {zoom}
                                            {zoom === 15 ? ' (disarankan)' : ''}
                                        </option>
                                    ))}
                                </Select>
                            )}
                        </Field>
                    </div>
                    </Part>

                    <Part id="sla" title="Batas waktu penanganan" summary={`${form.data.sla_tinggi_hours} / ${form.data.sla_sedang_hours} / ${form.data.sla_rendah_hours} jam (tinggi / sedang / rendah)`}>
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                        {slaFields.map((item) => (
                            <Field key={item.key} label={`${item.label} (jam)`} error={form.errors[item.key]} hint={item.hint}>
                                {(f) => (
                                    <Input
                                        {...f}
                                        type="number"
                                        inputMode="numeric"
                                        min={1}
                                        max={item.key === 'sla_tinggi_hours' ? 720 : item.key === 'sla_sedang_hours' ? 2160 : 4320}
                                        required
                                        value={form.data[item.key]}
                                        onChange={(e) => form.setData(item.key, e.target.value)}
                                    />
                                )}
                            </Field>
                        ))}
                    </div>
                    </Part>

                    <Part id="fasilitas" title="Fasilitas penting" summary={`${facilities.length} fasilitas tercatat`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-[15px] text-ink-2">
                        <span className="font-mono text-[18px] font-bold">{facilities.length}</span> fasilitas tercatat
                        {facilities.some((item) => item.source === 'osm') && ` (${facilities.filter((item) => item.source === 'osm').length} dari OpenStreetMap)`}
                    </p>
                    <Button type="button" variant="outline" icon={<CloudArrowDown className="size-4" />} loading={syncing} onClick={sync}>
                        Ambil dari OpenStreetMap
                    </Button>
                </div>

                {facilities.length > 0 && (
                    <ul className="mt-5 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                        {facilities.map((item) => (
                            <li key={item.id} className="flex items-center gap-3 border-t border-line py-3">
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-[15px] font-semibold">{item.name}</span>
                                    <span className="text-[13px] text-mute">
                                        {typeLabel(item.type)} · {item.source === 'osm' ? 'OpenStreetMap' : 'Manual'}
                                    </span>
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setRemoving(item)}
                                    aria-label={`Hapus ${item.name}`}
                                    className="grid size-10 place-items-center rounded-full text-mute transition-colors hover:bg-signal-soft hover:text-signal"
                                >
                                    <Trash className="size-4" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}

                <div className={cn('space-y-5', facilities.length > 0 ? 'mt-7 border-t border-line-strong pt-6' : 'mt-6')}>
                    <h3 className="text-[16px] font-bold">Tambah fasilitas manual</h3>
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                        <Field label="Nama" error={facility.errors.name}>
                            {(f) => <Input
                                    {...f}
                                    maxLength={150}
                                    placeholder="Contoh: SD Negeri 3"
                                    value={facility.data.name}
                                    onChange={(e) => facility.setData('name', e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                            e.preventDefault();
                                            if (facility.data.name && picked) addFacility();
                                        }
                                    }}
                                />}
                        </Field>
                        <Field label="Jenis" error={facility.errors.type}>
                            {(f) => (
                                <Select {...f} value={facility.data.type} onChange={(e) => facility.setData('type', e.target.value as FacilityType)}>
                                    {facilityTypes.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </Select>
                            )}
                        </Field>
                    </div>

                    <LocationPicker
                        region={{ latitude: center.latitude, longitude: center.longitude, zoom: Number(form.data.zoom) || 15, name: form.data.name || 'wilayah ini' }}
                        value={picked}
                        onChange={(value) => facility.setData((data) => ({ ...data, latitude: value ? Number(value.latitude.toFixed(7)) : null, longitude: value ? Number(value.longitude.toFixed(7)) : null }))}
                        hint="Ketuk peta untuk menandai letak fasilitas."
                    />
                    {facility.errors.latitude && (
                        <p role="alert" className="text-[14px] font-semibold text-signal">
                            {facility.errors.latitude}
                        </p>
                    )}

                    <Button type="button" onClick={() => addFacility()} icon={<Plus className="size-4" />} loading={facility.processing} disabled={!facility.data.name || !picked}>
                        Tambah fasilitas
                    </Button>
                </div>
                    </Part>
                </Accordion>

                <div className="mt-6 flex flex-wrap items-center gap-4">
                    <Button type="submit" size="lg" loading={form.processing}>
                        Simpan pengaturan
                    </Button>
                    {form.recentlySuccessful && <p role="status" className="text-[15px] font-bold text-moss">Tersimpan.</p>}
                </div>
            </form>

            <ConfirmDialog
                open={removing !== null}
                onClose={() => setRemoving(null)}
                onConfirm={() => {
                    if (!removing) return;
                    router.delete(route('admin.region.facilities.destroy', removing.id), { preserveScroll: true, onFinish: () => setRemoving(null) });
                }}
                danger
                title={`Hapus ${removing?.name ?? 'fasilitas'}?`}
                description="Skor laporan di sekitarnya dihitung ulang pada pembaruan berikutnya."
                confirmLabel="Hapus"
            />
        </>
    );
}
