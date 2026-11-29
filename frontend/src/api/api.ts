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
} from "../types";

export interface Api {
  login(credentials: LoginRequest): Promise<User>;
  logout(): Promise<void>;
  me(): Promise<User>;
  listUsers(): Promise<User[]>;
  createUser(data: CreateUserRequest): Promise<User>;
  updateUser(id: number, data: UpdateUserRequest): Promise<User>;
  listProjects(): Promise<Project[]>;
  listTimesheets(filters?: TimesheetFilters): Promise<PaginatedResponse<Timesheet>>;
  createTimesheet(data: TimesheetInput): Promise<Timesheet>;
  getTimesheet(id: number): Promise<Timesheet>;
  updateTimesheet(id: number, data: TimesheetInput): Promise<Timesheet>;
  deleteTimesheet(id: number): Promise<void>;
  getReport(filters?: ReportFilters): Promise<ReportResponse>;
}