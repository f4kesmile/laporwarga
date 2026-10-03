export type ReportStatus = 'menunggu' | 'diproses' | 'selesai' | 'ditolak';
export type Urgency = 'tinggi' | 'sedang' | 'rendah';
export type AiStatus = 'pending' | 'done' | 'failed';
export type Role = 'warga' | 'admin';

export interface Option<T extends string = string> {
    value: T;
    label: string;
}

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: Role;
    avatar: string | null;
    initials: string;
    email_verified: boolean;
    google_linked: boolean;
    has_password: boolean;
}

export interface NotificationItem {
    id: string;
    read: boolean;
    created_at: string;
    data: {
        kind: 'status' | 'response' | 'new_report' | 'urgent';
        title: string;
        body: string;
        report_id: number;
        url: string;
    };
}

export interface SharedData {
    appName: string;
    auth: { user: AuthUser | null };
    notifications: { unread: number; latest: NotificationItem[] } | null;
    flash: { success: string | null; warning: string | null; status: string | null };
    features: { google: boolean };
    passwordPolicy: { min: number; mixedCase: boolean; numbers: boolean; uncompromised: boolean };
    enums: {
        statuses: Option<ReportStatus>[];
        urgencies: Option<Urgency>[];
        aiStatuses: Option<AiStatus>[];
    };
    errors: Record<string, string>;
    [key: string]: unknown;
}

export interface Category {
    id: number;
    name: string;
}

export interface ReportResponse {
    id: number;
    message: string;
    author: string;
    created_at: string;
}

export interface ReportHistory {
    id: number;
    from: ReportStatus | null;
    to: ReportStatus;
    actor: string | null;
    created_at: string;
}

export interface Report {
    id: number;
    title: string;
    excerpt: string;
    content: string;
    location: string | null;
    photo_url: string | null;
    status: ReportStatus;
    urgency: Urgency | null;
    ai_status: AiStatus;
    ai_summary: string | null;
    ai_analyzed_at: string | null;
    created_at: string;
    updated_at: string;
    resolved_at: string | null;
    can: { update: boolean; delete: boolean };
    category?: Category | null;
    user?: { id: number; name: string; email?: string; phone?: string | null };
    responses?: ReportResponse[];
    histories?: ReportHistory[];
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

/** Bentuk JSON dari ResourceCollection Laravel yang dipaginasi. */
export interface Paginated<T> {
    data: T[];
    links: { first: string | null; last: string | null; prev: string | null; next: string | null };
    meta: {
        current_page: number;
        from: number | null;
        last_page: number;
        links: PaginationLink[];
        per_page: number;
        to: number | null;
        total: number;
    };
}

/** Bentuk JSON dari LengthAwarePaginator biasa (tanpa Resource). */
export interface SimplePaginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: PaginationLink[];
}
