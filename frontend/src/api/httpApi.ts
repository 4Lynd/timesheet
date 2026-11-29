import type {
  CreateUserRequest,
  FieldErrors,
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
} from "../types";
import type { Api } from "./api";
import { ApiError } from "./ApiError";

const API_BASE_PATH = "/api";
export const UNAUTHORIZED_EVENT = "timesheet:unauthorized";

type QueryParams = Record<string, string | number | undefined>;

interface RequestOptions {
  method?: string;
  body?: unknown;
  query?: QueryParams;
  notifyOnUnauthorized?: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseFieldErrors(value: unknown): FieldErrors | undefined {
  if (!isRecord(value)) return undefined;

  const entries = Object.entries(value).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function toApiError(response: Response, body: unknown): ApiError {
  const message =
    isRecord(body) && typeof body.message === "string"
      ? body.message
      : response.statusText || "Terjadi kesalahan pada server";
  const fieldErrors = isRecord(body)
    ? parseFieldErrors(body.fieldErrors)
    : undefined;

  return new ApiError(response.status, message, fieldErrors);
}

export class HttpApi implements Api {
  private async request<T>(
    path: string,
    {
      method = "GET",
      body,
      query,
      notifyOnUnauthorized = true,
    }: RequestOptions = {},
  ): Promise<T> {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined) searchParams.set(key, String(value));
    }
    const search = searchParams.toString();
    const url = `${API_BASE_PATH}${path}${search ? `?${search}` : ""}`;

    const headers: Record<string, string> = { Accept: "application/json" };
    if (body !== undefined) headers["Content-Type"] = "application/json";

    const response = await fetch(url, {
      method,
      credentials: "include",
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (response.status === 204) return undefined as T;

    const text = await response.text();
    let responseBody: unknown;
    if (text) {
      try {
        responseBody = JSON.parse(text);
      } catch {
        responseBody = undefined;
      }
    }

    if (!response.ok) {
      if (response.status === 401 && notifyOnUnauthorized) {
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
      }
      throw toApiError(response, responseBody);
    }

    if (text && responseBody === undefined) {
      throw new ApiError(response.status, "Respons server tidak valid");
    }

    return responseBody as T;
  }

  login(credentials: LoginRequest): Promise<User> {
    return this.request<User>("/auth/login", {
      method: "POST",
      body: credentials,
      notifyOnUnauthorized: false,
    });
  }

  logout(): Promise<void> {
    return this.request<void>("/auth/logout", { method: "POST" });
  }

  me(): Promise<User> {
    return this.request<User>("/me");
  }

  listUsers(): Promise<User[]> {
    return this.request<User[]>("/users");
  }

  createUser(data: CreateUserRequest): Promise<User> {
    return this.request<User>("/users", { method: "POST", body: data });
  }

  updateUser(id: number, data: UpdateUserRequest): Promise<User> {
    return this.request<User>(`/users/${id}`, { method: "PATCH", body: data });
  }

  listProjects(): Promise<Project[]> {
    return this.request<Project[]>("/projects");
  }

  listTimesheets(filters?: TimesheetFilters): Promise<PaginatedResponse<Timesheet>> {
    return this.request<PaginatedResponse<Timesheet>>("/timesheets", {
      query: {
        page: filters?.page,
        size: filters?.size,
        date_from: filters?.date_from,
        date_to: filters?.date_to,
        project_id: filters?.project_id,
        user_id: filters?.user_id,
      },
    });
  }

  createTimesheet(data: TimesheetInput): Promise<Timesheet> {
    return this.request<Timesheet>("/timesheets", { method: "POST", body: data });
  }

  getTimesheet(id: number): Promise<Timesheet> {
    return this.request<Timesheet>(`/timesheets/${id}`);
  }

  updateTimesheet(id: number, data: TimesheetInput): Promise<Timesheet> {
    return this.request<Timesheet>(`/timesheets/${id}`, { method: "PUT", body: data });
  }

  deleteTimesheet(id: number): Promise<void> {
    return this.request<void>(`/timesheets/${id}`, { method: "DELETE" });
  }

  getReport(filters?: ReportFilters): Promise<ReportResponse> {
    return this.request<ReportResponse>("/reports/timesheets", {
      query: {
        user_id: filters?.user_id,
        date_from: filters?.date_from,
        date_to: filters?.date_to,
        project_id: filters?.project_id,
      },
    });
  }
}
