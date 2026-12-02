import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../api";
import { parseApiError } from "../api/ApiError";
import { FormField } from "../components/FormField";
import { Pagination } from "../components/Pagination";
import { useAuth } from "../context/AuthContext";
import type {
  FieldErrors,
  PaginatedResponse,
  Project,
  Timesheet,
  TimesheetFilters,
  TimesheetInput,
  User,
} from "../types";
import { formatDuration } from "../utils/formatDuration";

const PAGE_SIZE = 10;
const EMPTY_PAGE: PaginatedResponse<Timesheet> = {
  items: [],
  page: 0,
  size: PAGE_SIZE,
  totalItems: 0,
  totalPages: 0,
};
const EMPTY_FILTERS = {
  dateFrom: "",
  dateTo: "",
  projectId: "",
  userId: "",
};
const EMPTY_FORM = {
  workDate: "",
  projectId: "",
  activity: "",
  durationMinutes: "",
  notes: "",
};

type FilterDraft = typeof EMPTY_FILTERS;
type TimesheetForm = typeof EMPTY_FORM;

const controlClassName =
  "w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100";

function today(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function queryFilters(filters: FilterDraft): TimesheetFilters {
  return {
    date_from: filters.dateFrom || undefined,
    date_to: filters.dateTo || undefined,
    project_id: filters.projectId ? Number(filters.projectId) : undefined,
    user_id: filters.userId ? Number(filters.userId) : undefined,
  };
}

function errorDescription(elementId: string, error?: string): string | undefined {
  return error ? `${elementId}-error` : undefined;
}

export function TimesheetPage() {
  const { user, isAdmin } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [optionsError, setOptionsError] = useState("");
  const [filterDraft, setFilterDraft] = useState<FilterDraft>({ ...EMPTY_FILTERS });
  const [appliedFilters, setAppliedFilters] = useState<TimesheetFilters>({});
  const [page, setPage] = useState(0);
  const [result, setResult] = useState<PaginatedResponse<Timesheet>>(EMPTY_PAGE);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [editing, setEditing] = useState<Timesheet | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<TimesheetForm>({ ...EMPTY_FORM });
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const listRequest = useRef(0);
  const optionsRequest = useRef(0);

  const loadTimesheets = useCallback(async () => {
    const requestId = ++listRequest.current;
    setListLoading(true);
    setListError("");
    try {
      const response = await api.listTimesheets({
        ...appliedFilters,
        page,
        size: PAGE_SIZE,
      });
      if (requestId !== listRequest.current) return;
      setResult(response);
    } catch (error) {
      if (requestId !== listRequest.current) return;
      setListError(parseApiError(error).message);
    } finally {
      if (requestId === listRequest.current) setListLoading(false);
    }
  }, [appliedFilters, page]);

  useEffect(() => {
    void loadTimesheets();
    return () => {
      listRequest.current += 1;
    };
  }, [loadTimesheets]);

  useEffect(() => {
    const requestId = ++optionsRequest.current;
    setOptionsError("");
    const requests: [Promise<Project[]>, Promise<User[]> | null] = [
      api.listProjects(),
      isAdmin ? api.listUsers() : null,
    ];
    Promise.all(requests)
      .then(([projectList, userList]) => {
        if (requestId !== optionsRequest.current) return;
        setProjects(projectList);
        setUsers(userList ?? []);
      })
      .catch((error: unknown) => {
        if (requestId === optionsRequest.current) {
          setOptionsError(parseApiError(error).message);
        }
      });
    return () => {
      optionsRequest.current += 1;
    };
  }, [isAdmin]);

  function applyFilters(event: FormEvent) {
    event.preventDefault();
    setSuccessMessage("");
    setListError("");
    setPage(0);
    setAppliedFilters(queryFilters(filterDraft));
  }

  function resetFilters() {
    setFilterDraft({ ...EMPTY_FILTERS });
    setAppliedFilters({});
    setPage(0);
    setSuccessMessage("");
    setListError("");
  }

  function openCreateForm() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, workDate: today() });
    setFormError("");
    setFieldErrors({});
    setSuccessMessage("");
    setFormOpen(true);
  }

  function openEditForm(item: Timesheet) {
    setEditing(item);
    setForm({
      workDate: item.workDate,
      projectId: String(item.projectId),
      activity: item.activity,
      durationMinutes: String(item.durationMinutes),
      notes: item.notes ?? "",
    });
    setFormError("");
    setFieldErrors({});
    setSuccessMessage("");
    setFormOpen(true);
  }

  function closeForm() {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
    setFormError("");
    setFieldErrors({});
  }

  function updateForm(field: keyof TimesheetForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setFormError("");
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function validateForm(): FieldErrors {
    const errors: FieldErrors = {};
    if (!form.workDate) errors.workDate = "Tanggal kerja harus diisi";
    if (!form.projectId) errors.projectId = "Project harus dipilih";
    if (!form.activity.trim()) errors.activity = "Aktivitas harus diisi";

    if (!form.durationMinutes.trim()) {
      errors.durationMinutes = "Durasi harus diisi";
    } else {
      const duration = Number(form.durationMinutes);
      if (!Number.isInteger(duration) || duration <= 0) {
        errors.durationMinutes = "Durasi harus bilangan bulat positif";
      }
    }
    return errors;
  }

  async function saveTimesheet(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const clientErrors = validateForm();
    setFormError("");
    setFieldErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    const input: TimesheetInput = {
      workDate: form.workDate,
      projectId: Number(form.projectId),
      activity: form.activity.trim(),
      durationMinutes: Number(form.durationMinutes),
      notes: form.notes.trim() || undefined,
    };
    const editingId = editing?.id;

    setSaving(true);
    try {
      if (editingId !== undefined) {
        await api.updateTimesheet(editingId, input);
      } else {
        await api.createTimesheet(input);
      }
      setFormOpen(false);
      setEditing(null);
      setSuccessMessage(
        editingId !== undefined
          ? "Timesheet berhasil diperbarui."
          : "Timesheet berhasil ditambahkan.",
      );
      await loadTimesheets();
    } catch (error) {
      const apiError = parseApiError(error);
      const apiFieldErrors = apiError.fieldErrors ?? {};
      setFieldErrors(apiFieldErrors);
      setFormError(
        Object.keys(apiFieldErrors).length > 0 ? "" : apiError.message,
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteTimesheet(item: Timesheet) {
    if (item.userId !== user?.id || deletingId !== null) return;
    if (!window.confirm(`Hapus timesheet "${item.activity}"?`)) return;

    setDeletingId(item.id);
    setListError("");
    setSuccessMessage("");
    try {
      await api.deleteTimesheet(item.id);
      setSuccessMessage("Timesheet berhasil dihapus.");
      if (result.items.length === 1 && page > 0) {
        setPage(page - 1);
      } else {
        await loadTimesheets();
      }
    } catch (error) {
      setListError(parseApiError(error).message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Timesheet</h2>
          <p className="mt-1 text-sm text-gray-600">
            Catat dan kelola aktivitas kerja Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Tambah
        </button>
      </div>

      {successMessage && (
        <div role="status" className="rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {successMessage}
        </div>
      )}
      {listError && (
        <div role="alert" className="rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {listError}
        </div>
      )}

      <section className="rounded-lg bg-white p-5 shadow-sm" aria-labelledby="filter-heading">
        <h3 id="filter-heading" className="mb-4 font-semibold text-gray-800">
          Filter
        </h3>
        {optionsError && (
          <p role="alert" className="mb-4 text-sm text-red-600">
            {optionsError}
          </p>
        )}
        <form onSubmit={applyFilters}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField label="Dari tanggal" htmlFor="filter-date-from">
              <input
                id="filter-date-from"
                type="date"
                value={filterDraft.dateFrom}
                max={filterDraft.dateTo || undefined}
                onChange={(event) =>
                  setFilterDraft((current) => ({ ...current, dateFrom: event.target.value }))
                }
                className={controlClassName}
              />
            </FormField>
            <FormField label="Sampai tanggal" htmlFor="filter-date-to">
              <input
                id="filter-date-to"
                type="date"
                value={filterDraft.dateTo}
                min={filterDraft.dateFrom || undefined}
                onChange={(event) =>
                  setFilterDraft((current) => ({ ...current, dateTo: event.target.value }))
                }
                className={controlClassName}
              />
            </FormField>
            <FormField label="Project" htmlFor="filter-project">
              <select
                id="filter-project"
                value={filterDraft.projectId}
                onChange={(event) =>
                  setFilterDraft((current) => ({ ...current, projectId: event.target.value }))
                }
                className={controlClassName}
              >
                <option value="">Semua project</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.code} — {project.name}
                  </option>
                ))}
              </select>
            </FormField>
            {isAdmin && (
              <FormField label="User" htmlFor="filter-user">
                <select
                  id="filter-user"
                  value={filterDraft.userId}
                  onChange={(event) =>
                    setFilterDraft((current) => ({ ...current, userId: event.target.value }))
                  }
                  className={controlClassName}
                >
                  <option value="">Semua user</option>
                  {users.map((listedUser) => (
                    <option key={listedUser.id} value={listedUser.id}>
                      {listedUser.name}
                    </option>
                  ))}
                </select>
              </FormField>
            )}
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="submit"
              className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Terapkan
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Reset
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-lg bg-white p-5 shadow-sm" aria-label="Daftar timesheet">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-gray-600">
                <th scope="col" className="px-4 py-3 font-medium">Tanggal</th>
                <th scope="col" className="px-4 py-3 font-medium">Project</th>
                <th scope="col" className="px-4 py-3 font-medium">Aktivitas</th>
                <th scope="col" className="px-4 py-3 font-medium">Durasi</th>
                <th scope="col" className="px-4 py-3 font-medium">Catatan</th>
                <th scope="col" className="px-4 py-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {listLoading && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                    Memuat data...
                  </td>
                </tr>
              )}
              {!listLoading && !listError && result.items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                    Belum ada data
                  </td>
                </tr>
              )}
              {result.items.map((item) => {
                const isOwner = item.userId === user?.id;
                return (
                  <tr key={item.id} className="align-top hover:bg-gray-50">
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                      <time dateTime={item.workDate}>{item.workDate}</time>
                    </td>
                    <td className="px-4 py-3 text-gray-700">
                      <div className="font-medium text-gray-800">{item.projectCode}</div>
                      <div className="text-xs text-gray-500">{item.projectName}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{item.activity}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                      <div>{item.durationMinutes} menit</div>
                      <div className="text-xs text-gray-500">
                        {formatDuration(item.durationMinutes)}
                      </div>
                    </td>
                    <td className="max-w-xs whitespace-pre-wrap break-words px-4 py-3 text-gray-700">
                      {item.notes || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {isOwner && (
                        <div className="flex gap-3">
                          <button
                            type="button"
                            onClick={() => openEditForm(item)}
                            disabled={deletingId !== null}
                            className="text-blue-600 hover:underline disabled:opacity-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteTimesheet(item)}
                            disabled={deletingId !== null}
                            className="text-red-600 hover:underline disabled:opacity-50"
                          >
                            {deletingId === item.id ? "Menghapus..." : "Delete"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {result.totalItems > 0 && (
          <Pagination
            page={page}
            totalPages={result.totalPages}
            totalItems={result.totalItems}
            size={PAGE_SIZE}
            onPageChange={setPage}
            disabled={listLoading || deletingId !== null}
          />
        )}
      </section>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="timesheet-form-title"
            className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl"
          >
            <h3 id="timesheet-form-title" className="mb-5 text-lg font-bold text-gray-800">
              {editing ? "Edit Timesheet" : "Tambah Timesheet"}
            </h3>
            <form noValidate onSubmit={(event) => void saveTimesheet(event)} className="space-y-4">
              {formError && (
                <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {formError}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Tanggal"
                  htmlFor="timesheet-work-date"
                  required
                  error={fieldErrors.workDate}
                >
                  <input
                    id="timesheet-work-date"
                    type="date"
                    value={form.workDate}
                    onChange={(event) => updateForm("workDate", event.target.value)}
                    disabled={saving}
                    required
                    autoFocus
                    aria-invalid={Boolean(fieldErrors.workDate)}
                    aria-describedby={errorDescription("timesheet-work-date", fieldErrors.workDate)}
                    className={controlClassName}
                  />
                </FormField>
                <FormField
                  label="Project"
                  htmlFor="timesheet-project"
                  required
                  error={fieldErrors.projectId}
                >
                  <select
                    id="timesheet-project"
                    value={form.projectId}
                    onChange={(event) => updateForm("projectId", event.target.value)}
                    disabled={saving}
                    required
                    aria-invalid={Boolean(fieldErrors.projectId)}
                    aria-describedby={errorDescription("timesheet-project", fieldErrors.projectId)}
                    className={controlClassName}
                  >
                    <option value="">Pilih project</option>
                    {editing && !projects.some((project) => project.id === editing.projectId) && (
                      <option value={editing.projectId}>
                        {editing.projectCode} — {editing.projectName}
                      </option>
                    )}
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.code} — {project.name}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
              <FormField
                label="Aktivitas"
                htmlFor="timesheet-activity"
                required
                error={fieldErrors.activity}
              >
                <input
                  id="timesheet-activity"
                  type="text"
                  value={form.activity}
                  onChange={(event) => updateForm("activity", event.target.value)}
                  disabled={saving}
                  required
                  aria-invalid={Boolean(fieldErrors.activity)}
                  aria-describedby={errorDescription("timesheet-activity", fieldErrors.activity)}
                  className={controlClassName}
                />
              </FormField>

              <FormField
                label="Durasi (menit)"
                htmlFor="timesheet-duration"
                required
                error={fieldErrors.durationMinutes}
              >
                <input
                  id="timesheet-duration"
                  type="number"
                  min="1"
                  step="1"
                  value={form.durationMinutes}
                  onChange={(event) => updateForm("durationMinutes", event.target.value)}
                  disabled={saving}
                  required
                  aria-invalid={Boolean(fieldErrors.durationMinutes)}
                  aria-describedby={errorDescription("timesheet-duration", fieldErrors.durationMinutes)}
                  className={controlClassName}
                />
              </FormField>
              <FormField
                label="Catatan (opsional)"
                htmlFor="timesheet-notes"
                error={fieldErrors.notes}
              >
                <textarea
                  id="timesheet-notes"
                  rows={3}
                  value={form.notes}
                  onChange={(event) => updateForm("notes", event.target.value)}
                  disabled={saving}
                  aria-invalid={Boolean(fieldErrors.notes)}
                  aria-describedby={errorDescription("timesheet-notes", fieldErrors.notes)}
                  className={`${controlClassName} resize-y`}
                />
              </FormField>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
