import type {
  CreateUserRequest,
  LoginRequest,
  PaginatedResponse,
  Project,
  ReportFilters,
  ReportResponse,
  Timesheet,
  TimesheetFilters,
  TimesheetInput,
  UpdateUserRequest,
  User,
  ReportRow,
} from "../types";
import type { Api } from "./api";
import { ApiError } from "./ApiError";

const DELAY_MS = 300;

function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, DELAY_MS));
}

let users: User[] = [
  { id: 1, name: "Administrator", email: "admin@example.com", role: "ADMIN", active: true },
  { id: 2, name: "Budi Santoso", email: "user1@example.com", role: "USER", active: true },
  { id: 3, name: "Siti Rahayu", email: "user2@example.com", role: "USER", active: true },
];

let projects: Project[] = [
  { id: 1, code: "PROJ-A", name: "Website Perusahaan", active: true },
  { id: 2, code: "PROJ-B", name: "Aplikasi Mobile", active: true },
  { id: 3, code: "PROJ-C", name: "Sistem Akuntansi", active: true },
  { id: 4, code: "PROJ-D", name: "Migrasi Cloud", active: true },
  { id: 5, code: "PROJ-E", name: "Project Tidak Aktif", active: false },
];

let timesheets: Timesheet[] = [];
let nextTimesheetId = 1;

timesheets = [
  { id: 1, userId: 2, userName: "Budi Santoso", projectId: 1, projectCode: "PROJ-A", projectName: "Website Perusahaan", workDate: "2026-01-05", activity: "Rapat requirement", durationMinutes: 60, notes: "Selesai" },
  { id: 2, userId: 2, userName: "Budi Santoso", projectId: 1, projectCode: "PROJ-A", projectName: "Website Perusahaan", workDate: "2026-01-06", activity: "Pengembangan fitur login", durationMinutes: 90, notes: null },
  { id: 3, userId: 2, userName: "Budi Santoso", projectId: 2, projectCode: "PROJ-B", projectName: "Aplikasi Mobile", workDate: "2026-01-07", activity: "Desain UI", durationMinutes: 45, notes: "Draft" },
  { id: 4, userId: 2, userName: "Budi Santoso", projectId: 1, projectCode: "PROJ-A", projectName: "Website Perusahaan", workDate: "2026-01-08", activity: "Testing", durationMinutes: 30, notes: "Bug fix" },
  { id: 5, userId: 2, userName: "Budi Santoso", projectId: 3, projectCode: "PROJ-C", projectName: "Sistem Akuntansi", workDate: "2026-01-09", activity: "Dokumentasi", durationMinutes: 120, notes: null },
  { id: 6, userId: 3, userName: "Siti Rahayu", projectId: 2, projectCode: "PROJ-B", projectName: "Aplikasi Mobile", workDate: "2026-01-05", activity: "Pengembangan API", durationMinutes: 90, notes: "Selesai" },
  { id: 7, userId: 3, userName: "Siti Rahayu", projectId: 2, projectCode: "PROJ-B", projectName: "Aplikasi Mobile", workDate: "2026-01-06", activity: "Testing", durationMinutes: 60, notes: null },
  { id: 8, userId: 3, userName: "Siti Rahayu", projectId: 4, projectCode: "PROJ-D", projectName: "Migrasi Cloud", workDate: "2026-01-07", activity: "Analisis server", durationMinutes: 150, notes: null },
  { id: 9, userId: 3, userName: "Siti Rahayu", projectId: 1, projectCode: "PROJ-A", projectName: "Website Perusahaan", workDate: "2026-01-08", activity: "Rapat tim", durationMinutes: 30, notes: null },
  { id: 10, userId: 3, userName: "Siti Rahayu", projectId: 3, projectCode: "PROJ-C", projectName: "Sistem Akuntansi", workDate: "2026-01-09", activity: "Implementasi modul", durationMinutes: 180, notes: null },
  { id: 11, userId: 2, userName: "Budi Santoso", projectId: 1, projectCode: "PROJ-A", projectName: "Website Perusahaan", workDate: "2026-01-12", activity: "Refactoring", durationMinutes: 60, notes: "Clean code" },
  { id: 12, userId: 2, userName: "Budi Santoso", projectId: 2, projectCode: "PROJ-B", projectName: "Aplikasi Mobile", workDate: "2026-01-13", activity: "Perbaikan bug", durationMinutes: 45, notes: null },
  { id: 13, userId: 2, userName: "Budi Santoso", projectId: 1, projectCode: "PROJ-A", projectName: "Website Perusahaan", workDate: "2026-01-14", activity: "Deployment", durationMinutes: 30, notes: "Produksi" },
  { id: 14, userId: 3, userName: "Siti Rahayu", projectId: 2, projectCode: "PROJ-B", projectName: "Aplikasi Mobile", workDate: "2026-01-12", activity: "Code review", durationMinutes: 60, notes: null },
  { id: 15, userId: 3, userName: "Siti Rahayu", projectId: 4, projectCode: "PROJ-D", projectName: "Migrasi Cloud", workDate: "2026-01-13", activity: "Konfigurasi", durationMinutes: 90, notes: null },
  { id: 16, userId: 1, userName: "Administrator", projectId: 1, projectCode: "PROJ-A", projectName: "Website Perusahaan", workDate: "2026-01-05", activity: "Supervisi", durationMinutes: 30, notes: null },
  { id: 17, userId: 1, userName: "Administrator", projectId: 3, projectCode: "PROJ-C", projectName: "Sistem Akuntansi", workDate: "2026-01-06", activity: "Audit", durationMinutes: 60, notes: null },
  { id: 18, userId: 2, userName: "Budi Santoso", projectId: 3, projectCode: "PROJ-C", projectName: "Sistem Akuntansi", workDate: "2026-01-15", activity: "Pelatihan", durationMinutes: 120, notes: null },
  { id: 19, userId: 3, userName: "Siti Rahayu", projectId: 1, projectCode: "PROJ-A", projectName: "Website Perusahaan", workDate: "2026-01-15", activity: "Meeting", durationMinutes: 45, notes: null },
  { id: 20, userId: 2, userName: "Budi Santoso", projectId: 4, projectCode: "PROJ-D", projectName: "Migrasi Cloud", workDate: "2026-01-16", activity: "Pengujian", durationMinutes: 75, notes: null },
  { id: 21, userId: 3, userName: "Siti Rahayu", projectId: 3, projectCode: "PROJ-C", projectName: "Sistem Akuntansi", workDate: "2026-01-16", activity: "Implementasi", durationMinutes: 90, notes: null },
  { id: 22, userId: 2, userName: "Budi Santoso", projectId: 1, projectCode: "PROJ-A", projectName: "Website Perusahaan", workDate: "2026-01-17", activity: "Documentasi", durationMinutes: 30, notes: null },
  { id: 23, userId: 3, userName: "Siti Rahayu", projectId: 2, projectCode: "PROJ-B", projectName: "Aplikasi Mobile", workDate: "2026-01-17", activity: "Deployment", durationMinutes: 60, notes: null },
  { id: 24, userId: 1, userName: "Administrator", projectId: 2, projectCode: "PROJ-B", projectName: "Aplikasi Mobile", workDate: "2026-01-17", activity: "Review", durationMinutes: 30, notes: null },
  { id: 25, userId: 2, userName: "Budi Santoso", projectId: 3, projectCode: "PROJ-C", projectName: "Sistem Akuntansi", workDate: "2026-01-18", activity: "Backup", durationMinutes: 45, notes: null },
];


function findUserByEmail(email: string): User | undefined {
  return users.find((u) => u.email === email);
}

function findUserById(id: number): User | undefined {
  return users.find((u) => u.id === id);
}

function findProjectById(id: number): Project | undefined {
  return projects.find((p) => p.id === id);
}

function findTimesheetById(id: number): Timesheet | undefined {
  return timesheets.find((t) => t.id === id);
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function formatDuration(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} menit`;
  if (minutes === 0) return `${hours} jam 0 menit`;
  return `${hours} jam ${minutes} menit`;
}

function paginate<T>(items: T[], page: number, size: number): PaginatedResponse<T> {
  const totalItems = items.length;
  const totalPages = Math.ceil(totalItems / size) || 1;
  const start = page * size;
  const end = start + size;
  return {
    items: items.slice(start, end),
    page,
    size,
    totalItems,
    totalPages,
  };
}

function getSessionUser(): User | null {
  try {
    const raw = sessionStorage.getItem("timesheet_user");
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

function setSessionUser(user: User | null): void {
  if (user) {
    sessionStorage.setItem("timesheet_user", JSON.stringify(user));
  } else {
    sessionStorage.removeItem("timesheet_user");
  }
}

function freshUser(id: number): User | undefined {
  return findUserById(id);
}

function requireAuth(sessionUser: User | null): User {
  if (!sessionUser) throw new ApiError(401, "Belum terautentikasi");
  const fresh = freshUser(sessionUser.id);
  if (!fresh || !fresh.active) throw new ApiError(401, "Akun tidak aktif");
  return fresh;
}

function requireAdmin(sessionUser: User): void {
  if (sessionUser.role !== "ADMIN") {
    throw new ApiError(403, "Akses terlarang: hanya Admin yang boleh melakukan operasi ini");
  }
}

export class MockApi implements Api {
  async login(credentials: LoginRequest): Promise<User> {
    await delay();
    if (!credentials.email || !credentials.password) {
      throw new ApiError(400, "Email dan password harus diisi");
    }
    const user = findUserByEmail(credentials.email);
    if (!user) {
      throw new ApiError(401, "Email atau password salah");
    }
    if (!user.active) {
      throw new ApiError(401, "Akun tidak aktif");
    }
    const publicUser: User = { ...user };
    setSessionUser(publicUser);
    return publicUser;
  }

  async logout(): Promise<void> {
    await delay();
    const sessionUser = getSessionUser();
    if (!sessionUser) throw new ApiError(401, "Belum terautentikasi");
    setSessionUser(null);
  }

  async me(): Promise<User> {
    await delay();
    const sessionUser = getSessionUser();
    return requireAuth(sessionUser);
  }

  async listUsers(): Promise<User[]> {
    await delay();
    const sessionUser = requireAuth(getSessionUser());
    requireAdmin(sessionUser);
    return users.map((u) => ({ ...u }));
  }

  async createUser(data: CreateUserRequest): Promise<User> {
    await delay();
    const sessionUser = requireAuth(getSessionUser());
    requireAdmin(sessionUser);
    if (!data.name || !data.email || !data.role || !data.password) {
      throw new ApiError(400, "Semua field wajib diisi");
    }
    if (findUserByEmail(data.email)) {
      throw new ApiError(409, "Email sudah terdaftar");
    }
    const newUser: User = {
      id: Math.max(...users.map((u) => u.id), 0) + 1,
      name: data.name,
      email: data.email,
      role: data.role,
      active: true,
    };
    users = [...users, newUser];
    return { ...newUser };
  }

  async updateUser(id: number, data: UpdateUserRequest): Promise<User> {
    await delay();
    const sessionUser = requireAuth(getSessionUser());
    requireAdmin(sessionUser);
    const user = findUserById(id);
    if (!user) throw new ApiError(404, "User tidak ditemukan");
    const updated: User = { ...user, ...data };
    users = users.map((u) => (u.id === id ? updated : u));
    return { ...updated };
  }

  async listProjects(): Promise<Project[]> {
    await delay();
    requireAuth(getSessionUser());
    return projects.filter((p) => p.active).map((p) => ({ ...p }));
  }

  async listTimesheets(filters?: TimesheetFilters): Promise<PaginatedResponse<Timesheet>> {
    await delay();
    const sessionUser = requireAuth(getSessionUser());

    if (filters?.date_from && filters?.date_to && filters.date_from > filters.date_to) {
      throw new ApiError(400, "Tanggal awal tidak boleh melewati tanggal akhir");
    }

    let filtered = timesheets;

    if (sessionUser.role === "USER") {
      filtered = filtered.filter((t) => t.userId === sessionUser.id);
      if (filters?.user_id !== undefined) {
        throw new ApiError(403, "User tidak boleh men-filter berdasarkan user lain");
      }
    } else if (filters?.user_id !== undefined) {
      filtered = filtered.filter((t) => t.userId === filters.user_id);
    }

    if (filters?.project_id !== undefined) {
      filtered = filtered.filter((t) => t.projectId === filters.project_id);
    }
    if (filters?.date_from) {
      filtered = filtered.filter((t) => t.workDate >= filters.date_from!);
    }
    if (filters?.date_to) {
      filtered = filtered.filter((t) => t.workDate <= filters.date_to!);
    }

    const page = filters?.page ?? 0;
    const size = filters?.size ?? 20;
    return paginate(filtered, page, size);
  }

  async createTimesheet(data: TimesheetInput): Promise<Timesheet> {
    await delay();
    const sessionUser = requireAuth(getSessionUser());

    if (!data.workDate || !data.projectId || !data.activity || data.durationMinutes == null) {
      throw new ApiError(400, "Semua field wajib diisi");
    }
    if (!isPositiveInteger(data.durationMinutes)) {
      throw new ApiError(400, "Durasi harus bilangan bulat positif");
    }

    const project = findProjectById(data.projectId);
    if (!project || !project.active) {
      throw new ApiError(400, "Project tidak tersedia atau tidak aktif");
    }

    const newTimesheet: Timesheet = {
      id: nextTimesheetId++,
      userId: sessionUser.id,
      userName: sessionUser.name,
      projectId: project.id,
      projectCode: project.code,
      projectName: project.name,
      workDate: data.workDate,
      activity: data.activity,
      durationMinutes: data.durationMinutes,
      notes: data.notes ?? null,
    };
    timesheets = [...timesheets, newTimesheet];
    return { ...newTimesheet };
  }

  async getTimesheet(id: number): Promise<Timesheet> {
    await delay();
    const sessionUser = requireAuth(getSessionUser());
    const timesheet = findTimesheetById(id);
    if (!timesheet) throw new ApiError(404, "Timesheet tidak ditemukan");
    if (sessionUser.role === "USER" && timesheet.userId !== sessionUser.id) {
      throw new ApiError(403, "Anda hanya dapat mengakses timesheet milik sendiri");
    }
    return { ...timesheet };
  }

  async updateTimesheet(id: number, data: TimesheetInput): Promise<Timesheet> {
    await delay();
    const sessionUser = requireAuth(getSessionUser());
    const timesheet = findTimesheetById(id);
    if (!timesheet) throw new ApiError(404, "Timesheet tidak ditemukan");
    if (timesheet.userId !== sessionUser.id) {
      throw new ApiError(403, "Anda hanya dapat mengubah timesheet milik sendiri");
    }

    if (!data.workDate || !data.projectId || !data.activity || data.durationMinutes == null) {
      throw new ApiError(400, "Semua field wajib diisi");
    }
    if (!isPositiveInteger(data.durationMinutes)) {
      throw new ApiError(400, "Durasi harus bilangan bulat positif");
    }

    const project = findProjectById(data.projectId);
    if (!project || !project.active) {
      throw new ApiError(400, "Project tidak tersedia atau tidak aktif");
    }

    const updated: Timesheet = {
      ...timesheet,
      workDate: data.workDate,
      projectId: project.id,
      projectCode: project.code,
      projectName: project.name,
      activity: data.activity,
      durationMinutes: data.durationMinutes,
      notes: data.notes ?? null,
    };
    timesheets = timesheets.map((t) => (t.id === id ? updated : t));
    return { ...updated };
  }

  async deleteTimesheet(id: number): Promise<void> {
    await delay();
    const sessionUser = requireAuth(getSessionUser());
    const timesheet = findTimesheetById(id);
    if (!timesheet) throw new ApiError(404, "Timesheet tidak ditemukan");
    if (timesheet.userId !== sessionUser.id) {
      throw new ApiError(403, "Anda hanya dapat menghapus timesheet milik sendiri");
    }
    timesheets = timesheets.filter((t) => t.id !== id);
  }

  async getReport(filters?: ReportFilters): Promise<ReportResponse> {
    await delay();
    const sessionUser = requireAuth(getSessionUser());

    if (filters?.date_from && filters?.date_to && filters.date_from > filters.date_to) {
      throw new ApiError(400, "Tanggal awal tidak boleh melewati tanggal akhir");
    }

    let filtered = timesheets;
    if (sessionUser.role === "USER") {
      if (filters?.user_id !== undefined) {
        throw new ApiError(403, "User tidak boleh men-filter laporan berdasarkan user lain");
      }
      filtered = filtered.filter((t) => t.userId === sessionUser.id);
    } else if (filters?.user_id !== undefined) {
      filtered = filtered.filter((t) => t.userId === filters.user_id);
    }

    if (filters?.project_id !== undefined) {
      filtered = filtered.filter((t) => t.projectId === filters.project_id);
    }
    if (filters?.date_from) {
      filtered = filtered.filter((t) => t.workDate >= filters.date_from!);
    }
    if (filters?.date_to) {
      filtered = filtered.filter((t) => t.workDate <= filters.date_to!);
    }

    const groups = new Map<string, ReportRow>();
    for (const t of filtered) {
      const key = `${t.userId}-${t.projectId}`;
      if (groups.has(key)) {
        const row = groups.get(key)!;
        row.entryCount += 1;
        row.totalMinutes += t.durationMinutes;
        row.totalFormatted = formatDuration(row.totalMinutes);
      } else {
        groups.set(key, {
          userId: t.userId,
          userName: t.userName,
          projectId: t.projectId,
          projectCode: t.projectCode,
          projectName: t.projectName,
          entryCount: 1,
          totalMinutes: t.durationMinutes,
          totalFormatted: formatDuration(t.durationMinutes),
        });
      }
    }

    const rows = Array.from(groups.values());
    const grandTotalMinutes = rows.reduce((sum, r) => sum + r.totalMinutes, 0);
    const grandEntryCount = rows.reduce((sum, r) => sum + r.entryCount, 0);

    return {
      rows,
      grandTotalMinutes,
      grandTotalFormatted: formatDuration(grandTotalMinutes),
      grandEntryCount,
    };
  }
}

export const mockApi = new MockApi();
nextTimesheetId = timesheets.length + 1;