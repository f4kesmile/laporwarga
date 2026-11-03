import { Field, Select } from '@/components/ui/field';
import { CheckCircle, CircleNotch, WarningCircle } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';

interface Item {
    id: string;
    name: string;
}

export interface ResolvedWilayah {
    name: string;
    type: 'kelurahan' | 'desa';
    district: string;
    city: string;
    province: string;
    latitude: number | null;
    longitude: number | null;
}

type Level = 'provinces' | 'regencies' | 'districts' | 'villages';

async function fetchList(level: Level, parent?: string): Promise<Item[]> {
    const response = await fetch(route('admin.region.options', { level, parent }), { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
    if (!response.ok) throw new Error('gagal');

    return ((await response.json()) as { data: Item[] }).data;
}

/**
 * Pilih wilayah bertingkat: provinsi → kabupaten/kota → kecamatan → desa/kelurahan.
 * Setelah desa dipilih, titik pusatnya dicari otomatis di OpenStreetMap.
 */
export function WilayahPicker({ onResolved }: { onResolved: (value: ResolvedWilayah) => void }) {
    const [provinces, setProvinces] = useState<Item[]>([]);
    const [regencies, setRegencies] = useState<Item[]>([]);
    const [districts, setDistricts] = useState<Item[]>([]);
    const [villages, setVillages] = useState<Item[]>([]);
    const [province, setProvince] = useState('');
    const [regency, setRegency] = useState('');
    const [district, setDistrict] = useState('');
    const [village, setVillage] = useState('');
    const [busy, setBusy] = useState<Level | 'locate' | null>('provinces');
    const [status, setStatus] = useState<{ tone: 'ok' | 'warn'; text: string } | null>(null);

    const load = async (level: Level, parent: string | undefined, set: (items: Item[]) => void) => {
        setBusy(level);
        try {
            set(await fetchList(level, parent));
            setStatus(null);
        } catch {
            set([]);
            setStatus({ tone: 'warn', text: 'Daftar wilayah belum bisa dimuat. Periksa koneksi lalu pilih ulang.' });
        } finally {
            setBusy(null);
        }
    };

    useEffect(() => {
        void load('provinces', undefined, setProvinces);
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const name = (items: Item[], id: string) => items.find((item) => item.id === id)?.name ?? '';

    const pickProvince = (id: string) => {
        setProvince(id);
        setRegency('');
        setDistrict('');
        setVillage('');
        setRegencies([]);
        setDistricts([]);
        setVillages([]);
        if (id) void load('regencies', id, setRegencies);
    };

    const pickRegency = (id: string) => {
        setRegency(id);
        setDistrict('');
        setVillage('');
        setDistricts([]);
        setVillages([]);
        if (id) void load('districts', id, setDistricts);
    };

    const pickDistrict = (id: string) => {
        setDistrict(id);
        setVillage('');
        setVillages([]);
        if (id) void load('villages', id, setVillages);
    };

    const pickVillage = async (id: string) => {
        setVillage(id);
        if (!id) return;

        const villageName = name(villages, id);
        const districtName = name(districts, district);
        const regencyName = name(regencies, regency);
        const provinceName = name(provinces, province);
        const type: ResolvedWilayah['type'] = /^kota\s/i.test(regencyName) ? 'kelurahan' : 'desa';

        const base: ResolvedWilayah = {
            name: `${type === 'desa' ? 'Desa' : 'Kelurahan'} ${villageName}`,
            type,
            district: `Kecamatan ${districtName}`,
            city: regencyName,
            province: provinceName,
            latitude: null,
            longitude: null,
        };

        setBusy('locate');
        setStatus(null);

        try {
            const response = await fetch(
                route('admin.region.locate', { village: villageName, district: districtName, regency: regencyName, province: provinceName }),
                { headers: { Accept: 'application/json' }, credentials: 'same-origin' },
            );
            const point = response.ok ? ((await response.json()) as { latitude: number; longitude: number; level: string } | null) : null;

            if (point) {
                onResolved({ ...base, latitude: point.latitude, longitude: point.longitude });
                setStatus({
                    tone: point.level === 'desa' ? 'ok' : 'warn',
                    text:
                        point.level === 'desa'
                            ? 'Titik pusat ditemukan di OpenStreetMap. Geser pin di peta bila kurang pas.'
                            : 'Desa ini belum ada di OpenStreetMap, jadi titik diarahkan ke wilayah di atasnya. Geser pin ke lokasi desa.',
                });
            } else {
                onResolved(base);
                setStatus({ tone: 'warn', text: 'Titik pusat belum ditemukan otomatis. Tandai sendiri di peta.' });
            }
        } catch {
            onResolved(base);
            setStatus({ tone: 'warn', text: 'Pencarian titik gagal. Tandai sendiri di peta.' });
        } finally {
            setBusy(null);
        }
    };

    const options = (items: Item[], placeholder: string) => (
        <>
            <option value="">{placeholder}</option>
            {items.map((item) => (
                <option key={item.id} value={item.id}>
                    {item.name}
                </option>
            ))}
        </>
    );

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field label="1. Provinsi">
                    {(f) => (
                        <Select {...f} value={province} disabled={busy === 'provinces'} onChange={(e) => pickProvince(e.target.value)}>
                            {options(provinces, busy === 'provinces' ? 'Memuat…' : 'Pilih provinsi')}
                        </Select>
                    )}
                </Field>
                <Field label="2. Kabupaten / kota">
                    {(f) => (
                        <Select {...f} value={regency} disabled={!province || busy === 'regencies'} onChange={(e) => pickRegency(e.target.value)}>
                            {options(regencies, busy === 'regencies' ? 'Memuat…' : 'Pilih kabupaten / kota')}
                        </Select>
                    )}
                </Field>
                <Field label="3. Kecamatan">
                    {(f) => (
                        <Select {...f} value={district} disabled={!regency || busy === 'districts'} onChange={(e) => pickDistrict(e.target.value)}>
                            {options(districts, busy === 'districts' ? 'Memuat…' : 'Pilih kecamatan')}
                        </Select>
                    )}
                </Field>
                <Field label="4. Desa / kelurahan">
                    {(f) => (
                        <Select {...f} value={village} disabled={!district || busy === 'villages'} onChange={(e) => void pickVillage(e.target.value)}>
                            {options(villages, busy === 'villages' ? 'Memuat…' : 'Pilih desa / kelurahan')}
                        </Select>
                    )}
                </Field>
            </div>

            {busy === 'locate' && (
                <p role="status" className="flex items-center gap-2 text-[14px] font-semibold text-ink-2">
                    <CircleNotch aria-hidden className="size-4 animate-spin" /> Mencari titik pusat di OpenStreetMap…
                </p>
            )}
            {status && busy !== 'locate' && (
                <p role="status" className={`flex items-start gap-2 text-[14px] font-semibold ${status.tone === 'ok' ? 'text-moss' : 'text-sun-text'}`}>
                    {status.tone === 'ok' ? <CheckCircle aria-hidden className="mt-0.5 size-4 shrink-0" /> : <WarningCircle aria-hidden className="mt-0.5 size-4 shrink-0" />}
                    {status.text}
                </p>
            )}
        </div>
    );
}
