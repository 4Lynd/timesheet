export type Role = "ADMIN" | "USER";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  active: boolean;
}

export interface Project {
  id: number;
  code: string;
  name: string;
  active?: boolean;
}

export interface Timesheet {
  id: number;
  userId: number;
  userName: string;
  projectId: number;
  projectCode: string;
  projectName: string;
  workDate: string; // "YYYY-MM-DD"
  activity: string;
  durationMinutes: number;
  notes: string | null;
}

export interface TimesheetInput {
  workDate: string; // "YYYY-MM-DD"
  projectId: number;
  activity: string;
  durationMinutes: number;
  notes?: string;
}

export interface FieldErrors {
  [key: string]: string;
}

export interface ApiErrorResponse {
  status: number;
  error: string;
  message: string;
  fieldErrors?: FieldErrors;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export interface ReportRow {
  userId: number;
  userName: string;
  projectId: number;
  projectCode: string;
  projectName: string;
  entryCount: number;
  totalMinutes: number;
  totalFormatted: string;
}

export interface ReportResponse {
  rows: ReportRow[];
  grandTotalMinutes: number;
  grandTotalFormatted: string;
  grandEntryCount: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CreateUserRequest {
  name: string;
  email: string;
  role: Role;
  password: string;
}

export interface UpdateUserRequest {
  name?: string;
  role?: Role;
  active?: boolean;
}

export interface TimesheetFilters {
  page?: number;
  size?: number;
  date_from?: string;
  date_to?: string;
  project_id?: number;
  user_id?: number;
}

export interface ReportFilters {
  user_id?: number;
  date_from?: string;
  date_to?: string;
  project_id?: number;
}