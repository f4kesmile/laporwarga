import { Switch } from '@heroui/react';
import type { SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { BellSlash, BellRinging } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

type State = 'unsupported' | 'blocked' | 'off' | 'on' | 'loading';

function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
    const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(padded);
    const output = new Uint8Array(new ArrayBuffer(raw.length));
    for (let i = 0; i < raw.length; i++) output[i] = raw.charCodeAt(i);

    return output;
}

function csrf(): string {
    return decodeURIComponent(document.cookie.split('; ').find((row) => row.startsWith('XSRF-TOKEN='))?.split('=')[1] ?? '');
}

async function send(method: 'POST' | 'DELETE', body: unknown) {
    const response = await fetch(route('push.' + (method === 'POST' ? 'store' : 'destroy')), {
        method,
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-XSRF-TOKEN': csrf() },
        body: JSON.stringify(body),
    });

    if (!response.ok) throw new Error('Gagal menyimpan pengaturan notifikasi.');
}

/** Tombol aktif/nonaktifkan notifikasi push di perangkat ini (muncul di layar HP walau aplikasi tertutup). */
export function PushToggle() {
    const { push } = usePage<SharedData>().props;
    const [state, setState] = useState<State>('loading');

    useEffect(() => {
        if (!push.publicKey) return;

        if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
            setState('unsupported');
            return;
        }

        if (Notification.permission === 'denied') {
            setState('blocked');
            return;
        }

        navigator.serviceWorker.ready
            .then((registration) => registration.pushManager.getSubscription())
            .then((subscription) => setState(subscription ? 'on' : 'off'))
            .catch(() => setState('unsupported'));
    }, [push.publicKey]);

    if (!push.publicKey) {
        return (
            <p className="text-[15px] leading-relaxed text-mute">
                Notifikasi HP belum aktif di layanan ini. Kabar tetap masuk lewat halaman Notifikasi dan email. (Pengelola perlu mengisi kunci VAPID di server agar fitur ini menyala.)
            </p>
        );
    }

    const enable = async () => {
        setState('loading');

        try {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                setState(permission === 'denied' ? 'blocked' : 'off');
                return;
            }

            const registration = await navigator.serviceWorker.ready;
            const subscription =
                (await registration.pushManager.getSubscription()) ??
                (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(push.publicKey!) }));

            const json = subscription.toJSON();
            await send('POST', { endpoint: json.endpoint, keys: json.keys, contentEncoding: (PushManager.supportedContentEncodings ?? ['aesgcm'])[0] });
            setState('on');
            toast.success('Notifikasi HP diaktifkan di perangkat ini.');
        } catch {
            setState('off');
            toast.error('Notifikasi HP belum bisa diaktifkan. Coba lagi.');
        }
    };

    const disable = async () => {
        setState('loading');

        try {
            const registration = await navigator.serviceWorker.ready;
            const subscription = await registration.pushManager.getSubscription();

            if (subscription) {
                await send('DELETE', { endpoint: subscription.endpoint });
                await subscription.unsubscribe();
            }

            setState('off');
        } catch {
            setState('on');
            toast.error('Gagal menonaktifkan notifikasi.');
        }
    };

    if (state === 'unsupported') {
        return (
            <p className="text-[15px] leading-relaxed text-mute">
                Browser ini belum mendukung notifikasi HP. Di iPhone, pasang Lapor Warga ke Layar Utama dulu lewat menu Bagikan, lalu buka dari sana.
            </p>
        );
    }

    if (state === 'blocked') {
        return <p className="text-[15px] leading-relaxed text-mute">Notifikasi diblokir di browser ini. Izinkan lewat pengaturan situs (ikon gembok di bilah alamat), lalu muat ulang halaman.</p>;
    }

    return (
        <div className="space-y-3">
            <Switch
                isSelected={state === 'on'}
                isDisabled={state === 'loading'}
                onChange={(selected: boolean) => (selected ? enable() : disable())}
                className="group items-center gap-3"
            >
                <Switch.Control className="bg-line-strong group-data-[selected=true]:bg-ink">
                    <Switch.Thumb className="bg-white shadow-sm" />
                </Switch.Control>
                <Switch.Content>
                    <span className="inline-flex items-center gap-2 text-[15px] font-semibold">
                        {state === 'on' ? <BellRinging aria-hidden className="size-4 text-moss" /> : <BellSlash aria-hidden className="size-4 text-mute" />}
                        {state === 'on' ? 'Aktif di perangkat ini' : 'Aktifkan notifikasi HP'}
                    </span>
                </Switch.Content>
            </Switch>
            <p className="text-[14px] leading-relaxed text-mute">
                Kabar muncul di layar HP walau aplikasi tertutup. Pengaturan ini hanya berlaku untuk perangkat dan browser yang sedang dipakai.
            </p>
        </div>
    );
}
