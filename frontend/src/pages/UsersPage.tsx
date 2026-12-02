import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { api } from "../api";
import { parseApiError } from "../api/ApiError";
import { FormField } from "../components/FormField";
import type { FieldErrors, Role, User } from "../types";

interface UserFormState {
  name: string;
  email: string;
  role: Role;
  password: string;
}

const EMPTY_FORM: UserFormState = {
  name: "",
  email: "",
  role: "USER",
  password: "",
};

const controlClassName =
  "w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-500 read-only:bg-gray-100 read-only:text-gray-500";
const primaryButtonClassName =
  "rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButtonClassName =
  "rounded border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50";

function errorDescription(elementId: string, error?: string): string | undefined {
  return error ? `${elementId}-error` : undefined;
}

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState<UserFormState>({ ...EMPTY_FORM });
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [statusTarget, setStatusTarget] = useState<User | null>(null);
  const [statusError, setStatusError] = useState("");
  const [statusSaving, setStatusSaving] = useState(false);
  const listRequest = useRef(0);

  const loadUsers = useCallback(async () => {
    const requestId = ++listRequest.current;
    setListLoading(true);
    setListError("");
    try {
      const response = await api.listUsers();
      if (requestId === listRequest.current) setUsers(response);
    } catch (error) {
      if (requestId !== listRequest.current) return;
      setUsers([]);
      setListError(parseApiError(error).message);
    } finally {
      if (requestId === listRequest.current) setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
    return () => {
      listRequest.current += 1;
    };
  }, [loadUsers]);

  function openCreateForm() {
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setFormError("");
    setFieldErrors({});
    setSuccessMessage("");
    setFormOpen(true);
  }

  function openEditForm(item: User) {
    setEditing(item);
    setForm({ name: item.name, email: item.email, role: item.role, password: "" });
    setFormError("");
    setFieldErrors({});
    setSuccessMessage("");
    setFormOpen(true);
  }

  function closeForm() {
    if (saving) return;
    setFormOpen(false);
    setEditing(null);
    setForm({ ...EMPTY_FORM });
    setFormError("");
    setFieldErrors({});
  }

  function updateForm<K extends keyof UserFormState>(field: K, value: UserFormState[K]) {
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
    if (!form.name.trim()) errors.name = "Nama harus diisi";

    if (!editing) {
      const email = form.email.trim();
      if (!email) {
        errors.email = "Email harus diisi";
      } else if (!/^[^\s@]+@[^\s@]+$/.test(email)) {
        errors.email = "Format email tidak valid";
      }
      if (!form.password.trim()) {
        errors.password = "Password harus diisi";
      } else if (form.password.length < 8) {
        errors.password = "Password minimal 8 karakter";
      }
    }
    return errors;
  }

  async function saveUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const clientErrors = validateForm();
    setFormError("");
    setFieldErrors(clientErrors);
    setSuccessMessage("");
    if (Object.keys(clientErrors).length > 0) return;

    const editingUser = editing;
    setSaving(true);
    try {
      const savedUser = editingUser
        ? await api.updateUser(editingUser.id, {
            name: form.name.trim(),
            role: form.role,
          })
        : await api.createUser({
            name: form.name.trim(),
            email: form.email.trim(),
            role: form.role,
            password: form.password,
          });

      setUsers((current) =>
        editingUser
          ? current.map((item) => (item.id === savedUser.id ? savedUser : item))
          : [...current, savedUser],
      );
      setFormOpen(false);
      setEditing(null);
      setForm({ ...EMPTY_FORM });
      setSuccessMessage(
        editingUser ? "User berhasil diperbarui." : "User berhasil ditambahkan.",
      );
    } catch (error) {
      const apiError = parseApiError(error);
      if (!editingUser && apiError.status === 409) {
        setFieldErrors({ email: apiError.message });
        setFormError("");
        return;
      }

      const apiFieldErrors = apiError.fieldErrors ?? {};
      setFieldErrors(apiFieldErrors);
      setFormError(
        Object.keys(apiFieldErrors).length > 0 ? "" : apiError.message,
      );
    } finally {
      setSaving(false);
    }
  }

  function openStatusConfirmation(item: User) {
    setStatusTarget(item);
    setStatusError("");
    setSuccessMessage("");
  }

  function closeStatusConfirmation() {
    if (statusSaving) return;
    setStatusTarget(null);
    setStatusError("");
  }

  async function changeStatus() {
    if (!statusTarget || statusSaving) return;

    const target = statusTarget;
    const active = !target.active;
    setStatusSaving(true);
    setStatusError("");
    try {
      const updatedUser = await api.updateUser(target.id, { active });
      setUsers((current) =>
        current.map((item) => (item.id === updatedUser.id ? updatedUser : item)),
      );
      setStatusTarget(null);
      setSuccessMessage(
        active ? "Akun berhasil diaktifkan." : "Akun berhasil dinonaktifkan.",
      );
    } catch (error) {
      setStatusError(parseApiError(error).message);
    } finally {
      setStatusSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Manajemen Users</h2>
          <p className="mt-1 text-sm text-gray-600">
            Kelola akun, role, dan status akses pengguna.
          </p>
        </div>
        <button type="button" onClick={openCreateForm} className={primaryButtonClassName}>
          Tambah User
        </button>
      </div>

      {successMessage && (
        <div
          role="status"
          className="rounded border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        >
          {successMessage}
        </div>
      )}
      {listError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{listError}</span>
          <button
            type="button"
            onClick={() => void loadUsers()}
            disabled={listLoading}
            className="self-start rounded border border-red-300 px-3 py-1.5 font-medium hover:bg-red-100 disabled:opacity-50 sm:self-auto"
          >
            Coba lagi
          </button>
        </div>
      )}

      <section className="rounded-lg bg-white p-5 shadow-sm" aria-label="Daftar users">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <caption className="sr-only">Daftar akun pengguna</caption>
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-gray-600">
                <th scope="col" className="px-4 py-3 font-medium">Nama</th>
                <th scope="col" className="px-4 py-3 font-medium">Email</th>
                <th scope="col" className="px-4 py-3 font-medium">Role</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {listLoading && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                    Memuat data users...
                  </td>
                </tr>
              )}
              {!listLoading && !listError && users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                    Belum ada user
                  </td>
                </tr>
              )}
              {!listLoading && !listError && users.map((item) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-800">{item.name}</td>
                  <td className="break-all px-4 py-3 text-gray-700">{item.email}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700">{item.role}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                        item.active
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {item.active ? "Aktif" : "Nonaktif"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => openEditForm(item)}
                        aria-label={`Edit ${item.name}`}
                        className="text-blue-600 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => openStatusConfirmation(item)}
                        aria-label={`${item.active ? "Nonaktifkan" : "Aktifkan"} ${item.name}`}
                        className={`hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                          item.active ? "text-red-600" : "text-green-700"
                        }`}
                      >
                        {item.active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-form-title"
            className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl"
          >
            <h3 id="user-form-title" className="mb-5 text-lg font-bold text-gray-800">
              {editing ? "Edit User" : "Tambah User"}
            </h3>
            <form noValidate onSubmit={(event) => void saveUser(event)} className="space-y-4">
              {formError && (
                <div role="alert" className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                  {formError}
                </div>
              )}
              <FormField
                label="Nama"
                htmlFor="user-name"
                required
                error={fieldErrors.name}
              >
                <input
                  id="user-name"
                  name="name"
                  type="text"
                  value={form.name}
                  onChange={(event) => updateForm("name", event.target.value)}
                  disabled={saving}
                  required
                  maxLength={100}
                  autoComplete="name"
                  autoFocus
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={errorDescription("user-name", fieldErrors.name)}
                  className={controlClassName}
                />
              </FormField>
              <FormField
                label="Email"
                htmlFor="user-email"
                required
                error={fieldErrors.email}
                hint={editing ? "Email tidak dapat diubah." : undefined}
              >
                <input
                  id="user-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={(event) => updateForm("email", event.target.value)}
                  disabled={saving}
                  readOnly={Boolean(editing)}
                  aria-readonly={Boolean(editing)}
                  required
                  maxLength={255}
                  autoComplete="email"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={errorDescription("user-email", fieldErrors.email)}
                  className={controlClassName}
                />
              </FormField>
              <FormField
                label="Role"
                htmlFor="user-role"
                required
                error={fieldErrors.role}
              >
                <select
                  id="user-role"
                  name="role"
                  value={form.role}
                  onChange={(event) => updateForm("role", event.target.value as Role)}
                  disabled={saving}
                  required
                  aria-invalid={Boolean(fieldErrors.role)}
                  aria-describedby={errorDescription("user-role", fieldErrors.role)}
                  className={controlClassName}
                >
                  <option value="USER">USER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </FormField>
              {!editing && (
                <FormField
                  label="Password Awal"
                  htmlFor="user-password"
                  required
                  error={fieldErrors.password}
                  hint="Minimal 8 karakter."
                >
                  <input
                    id="user-password"
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={(event) => updateForm("password", event.target.value)}
                    disabled={saving}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={errorDescription("user-password", fieldErrors.password)}
                    className={controlClassName}
                  />
                </FormField>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className={secondaryButtonClassName}
                >
                  Batal
                </button>
                <button type="submit" disabled={saving} className={primaryButtonClassName}>
                  {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Tambah User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {statusTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="status-dialog-title"
            aria-describedby="status-dialog-description"
            className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
          >
            <h3 id="status-dialog-title" className="text-lg font-bold text-gray-800">
              {statusTarget.active ? "Nonaktifkan Akun" : "Aktifkan Akun"}
            </h3>
            <p id="status-dialog-description" className="mt-3 text-sm text-gray-600">
              {statusTarget.active ? "Nonaktifkan" : "Aktifkan"} akun{" "}
              <strong className="text-gray-800">{statusTarget.name}</strong> ({statusTarget.email})?
              {statusTarget.active && (
                <span className="mt-2 block">
                  Akun tidak akan dapat login setelah dinonaktifkan.
                </span>
              )}
            </p>
            {statusError && (
              <div role="alert" className="mt-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {statusError}
              </div>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeStatusConfirmation}
                disabled={statusSaving}
                autoFocus
                className={secondaryButtonClassName}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void changeStatus()}
                disabled={statusSaving}
                className={
                  statusTarget.active
                    ? "rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    : primaryButtonClassName
                }
              >
                {statusSaving
                  ? "Memproses..."
                  : statusTarget.active
                    ? "Ya, Nonaktifkan"
                    : "Ya, Aktifkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
