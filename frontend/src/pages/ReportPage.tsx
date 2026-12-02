import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import { parseApiError } from "../api/ApiError";
import { useAuth } from "../context/AuthContext";
import type { Project, ReportFilters, ReportResponse, User } from "../types";

interface FilterState {
  date_from: string;
  date_to: string;
  project_id: string;
  user_id: string;
}

const initialFilters: FilterState = {
  date_from: "",
  date_to: "",
  project_id: "",
  user_id: "",
};

const emptyReport: ReportResponse = {
  rows: [],
  grandEntryCount: 0,
  grandTotalMinutes: 0,
  grandTotalFormatted: "0 menit",
};

const controlClass =
  "w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none";

export function ReportPage() {
  const { isAdmin } = useAuth();
  const [filters, setFilters] = useState<FilterState>(initialFilters);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [report, setReport] = useState<ReportResponse>(emptyReport);
  const [loading, setLoading] = useState(true);
  const [reportError, setReportError] = useState("");
  const [optionsError, setOptionsError] = useState("");
  const requestId = useRef(0);

  const loadReport = useCallback(async (reportFilters?: ReportFilters) => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setReportError("");

    try {
      const data = await api.getReport(reportFilters);
      if (currentRequest === requestId.current) {
        setReport(data);
      }
    } catch (error) {
      if (currentRequest === requestId.current) {
        setReport(emptyReport);
        setReportError(parseApiError(error).message);
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadReport();
    return () => {
      requestId.current += 1;
    };
  }, [loadReport]);

  useEffect(() => {
    let active = true;

    const loadOptions = async () => {
      setOptionsError("");
      try {
        const [projectList, userList] = await Promise.all([
          api.listProjects(),
          isAdmin ? api.listUsers() : Promise.resolve([]),
        ]);
        if (active) {
          setProjects(projectList);
          setUsers(userList);
        }
      } catch (error) {
        if (active) {
          setOptionsError(parseApiError(error).message);
        }
      }
    };

    void loadOptions();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void loadReport({
      date_from: filters.date_from || undefined,
      date_to: filters.date_to || undefined,
      project_id: filters.project_id ? Number(filters.project_id) : undefined,
      user_id:
        isAdmin && filters.user_id ? Number(filters.user_id) : undefined,
    });
  };

  const handleReset = () => {
    setFilters(initialFilters);
    void loadReport();
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm">
      <h2 className="text-xl font-bold text-gray-800 mb-4">Rekap Timesheet</h2>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
      >
        <div>
          <label htmlFor="date_from" className="block text-sm font-medium text-gray-700 mb-1">
            Dari Tanggal
          </label>
          <input
            id="date_from"
            name="date_from"
            type="date"
            value={filters.date_from}
            onChange={(event) =>
              setFilters((current) => ({ ...current, date_from: event.target.value }))
            }
            className={controlClass}
          />
        </div>

        <div>
          <label htmlFor="date_to" className="block text-sm font-medium text-gray-700 mb-1">
            Sampai Tanggal
          </label>
          <input
            id="date_to"
            name="date_to"
            type="date"
            value={filters.date_to}
            onChange={(event) =>
              setFilters((current) => ({ ...current, date_to: event.target.value }))
            }
            className={controlClass}
          />
        </div>

        <div>
          <label htmlFor="project_id" className="block text-sm font-medium text-gray-700 mb-1">
            Project
          </label>
          <select
            id="project_id"
            name="project_id"
            value={filters.project_id}
            onChange={(event) =>
              setFilters((current) => ({ ...current, project_id: event.target.value }))
            }
            className={controlClass}
          >
            <option value="">Semua Project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.code} - {project.name}
              </option>
            ))}
          </select>
        </div>

        {isAdmin && (
          <div>
            <label htmlFor="user_id" className="block text-sm font-medium text-gray-700 mb-1">
              User
            </label>
            <select
              id="user_id"
              name="user_id"
              value={filters.user_id}
              onChange={(event) =>
                setFilters((current) => ({ ...current, user_id: event.target.value }))
              }
              className={controlClass}
            >
              <option value="">Semua User</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex gap-2 md:col-span-2 lg:col-span-4">
          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Memuat..." : "Terapkan Filter"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={loading}
            className="border border-gray-300 text-gray-700 px-4 py-2 rounded hover:bg-gray-50 disabled:opacity-50"
          >
            Reset
          </button>
        </div>
      </form>

      {optionsError && (
        <div role="alert" className="text-red-600 text-sm mb-4">
          {optionsError}
        </div>
      )}
      {reportError && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {reportError}
        </div>
      )}

      {loading ? (
        <div role="status" aria-live="polite" className="text-gray-600 text-center py-8">
          Memuat rekap...
        </div>
      ) : (
        !reportError && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th scope="col" className="border border-gray-200 px-4 py-3">User</th>
                  <th scope="col" className="border border-gray-200 px-4 py-3">Project</th>
                  <th scope="col" className="border border-gray-200 px-4 py-3 text-right">Jumlah Entri</th>
                  <th scope="col" className="border border-gray-200 px-4 py-3 text-right">Total Menit</th>
                  <th scope="col" className="border border-gray-200 px-4 py-3 text-right">Total Durasi</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="border border-gray-200 px-4 py-8 text-center text-gray-600">
                      Tidak ada data
                    </td>
                  </tr>
                ) : (
                  report.rows.map((row) => (
                    <tr key={`${row.userId}-${row.projectId}`} className="hover:bg-gray-50">
                      <td className="border border-gray-200 px-4 py-3">{row.userName}</td>
                      <td className="border border-gray-200 px-4 py-3">
                        {row.projectCode} - {row.projectName}
                      </td>
                      <td className="border border-gray-200 px-4 py-3 text-right">{row.entryCount}</td>
                      <td className="border border-gray-200 px-4 py-3 text-right">{row.totalMinutes}</td>
                      <td className="border border-gray-200 px-4 py-3 text-right">{row.totalFormatted}</td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr className="bg-gray-100 font-semibold">
                  <th scope="row" colSpan={2} className="border border-gray-200 px-4 py-3 text-left">
                    Grand Total
                  </th>
                  <td className="border border-gray-200 px-4 py-3 text-right">{report.grandEntryCount}</td>
                  <td className="border border-gray-200 px-4 py-3 text-right">{report.grandTotalMinutes}</td>
                  <td className="border border-gray-200 px-4 py-3 text-right">{report.grandTotalFormatted}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )
      )}
    </div>
  );
}
