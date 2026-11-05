export type ReportStatus = 'menunggu' | 'diproses' | 'selesai' | 'ditolak';
export type Urgency = 'tinggi' | 'sedang' | 'rendah';
export type AiStatus = 'pending' | 'done' | 'failed';
export type Role = 'warga' | 'petugas' | 'lurah' | 'admin';
export type FacilityType = 'sekolah' | 'kesehatan' | 'pasar' | 'ibadah' | 'kantor' | 'lainnya';
export type LocationSource = 'gps' | 'pin' | 'exif' | 'teks';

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
        kind: 'status' | 'response' | 'new_report' | 'urgent' | 'assigned' | 'sla_warning' | 'sla_breach' | 'handled' | 'reopened';
        title: string;
        body: string;
        report_id: number;
        url: string;
    };
}

/** Wilayah layanan yang diatur admin (kelurahan atau desa). */
export interface Region {
    name: string;
    type: 'kelurahan' | 'desa';
    district: string | null;
    city: string | null;
    province: string | null;
    latitude: number;
    longitude: number;
    zoom: number;
    sla: { tinggi: number; sedang: number; rendah: number };
}

export interface SharedData {
    appName: string;
    region: Region;
    push: { publicKey: string | null };
    auth: { user: AuthUser | null };
    notifications: { unread: number; latest: NotificationItem[] } | null;
    flash: { success: string | null; warning: string | null; status: string | null };
    features: { google: boolean };
    passwordPolicy: { min: number; mixedCase: boolean; numbers: boolean; uncompromised: boolean };
    enums: {
        statuses: Option<ReportStatus>[];
        urgencies: Option<Urgency>[];
        aiStatuses: Option<AiStatus>[];
        roles: Option<Role>[];
        facilityTypes: Option<FacilityType>[];
    };
    errors: Record<string, string>;
    [key: string]: unknown;
}

export interface Category {
    id: number;
    name: string;
    slug?: string;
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

export interface PriorityInfo {
    score: number;
    parts: { dampak: number; serupa: number; umur: number; fasilitas: number } | null;
    reasons: string[];
    detail: {
        similar_reports: number;
        supports: number;
        age_hours: number;
        sla_hours: number;
        facility: { name: string; type: string; type_label: string; distance: number } | null;
        category_weight: number;
    } | null;
}

export interface SlaInfo {
    state: 'ok' | 'warning' | 'overdue' | 'done';
    percent: number;
    due_at: string;
}

export interface Resolution {
    note: string | null;
    photo_url: string | null;
    confirmation: 'beres' | null;
    confirmed_at: string | null;
    awaiting: boolean;
}

export interface Report {
    id: number;
    title: string;
    excerpt: string;
    content: string;
    location: string | null;
    latitude: number | null;
    longitude: number | null;
    location_source: LocationSource | null;
    photo_url: string | null;
    reopened_count: number;
    urgency_locked?: boolean;
    priority?: PriorityInfo;
    assigned_at: string | null;
    due_at: string | null;
    sla: SlaInfo | null;
    resolution?: Resolution;
    supports_count?: number;
    i_supported?: boolean;
    assignee?: { id: number; name: string; phone?: string | null } | null;
    status: ReportStatus;
    urgency: Urgency | null;
    ai_status: AiStatus;
    ai_summary: string | null;
    ai_analyzed_at: string | null;
    created_at: string;
    updated_at: string;
    resolved_at: string | null;
    can: { update: boolean; delete: boolean; confirm: boolean; support: boolean; work: boolean; manage: boolean };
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

/** Satu kotak (±275 m) pada peta transparansi. */
export interface MapCell {
    lat: number;
    lng: number;
    total: number;
    open: number;
    resolved: number;
    category: string | null;
    label: string | null;
}

export interface PublicStats {
    total: number;
    resolved: number;
    in_progress: number;
    waiting: number;
    resolved_rate: number;
    avg_resolution_hours: number | null;
    this_month: number;
    categories: { id: number; name: string; total: number }[];
    cells: MapCell[];
    hotspots: MapCell[];
    facilities: { id: number; name: string; type: FacilityType; lat: number; lng: number }[];
    region: Region;
}

export interface Assignee {
    id: number;
    name: string;
    open: number;
}
