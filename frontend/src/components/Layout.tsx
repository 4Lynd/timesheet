import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  if (!isAuthenticated || !user) return <>{children}</>;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="font-bold text-lg text-gray-800">Timesheet</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/" className={isAdmin ? "px-3 py-2 text-blue-600 hover:bg-blue-50 rounded" : "px-3 py-2 text-gray-600 hover:bg-gray-100 rounded"}>
              Timesheet
            </Link>
            <Link to="/reports" className={isAdmin ? "px-3 py-2 text-blue-600 hover:bg-blue-50 rounded" : "px-3 py-2 text-gray-600 hover:bg-gray-100 rounded"}>
              Rekap
            </Link>
            {isAdmin && (
              <Link to="/users" className="px-3 py-2 text-blue-600 hover:bg-blue-50 rounded">
                Users
              </Link>
            )}
            <button
              onClick={handleLogout}
              className="px-3 py-2 text-red-600 hover:bg-red-50 rounded"
            >
              Logout
            </button>
          </div>
          <div className="text-sm text-gray-600">
            {user.name} ({user.role})
          </div>
        </div>
      </nav>
      <div className="max-w-7xl mx-auto px-4 py-6">{children}</div>
    </div>
  );
}