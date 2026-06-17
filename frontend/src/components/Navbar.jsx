import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => { logout(); navigate("/"); };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-16">
        <Link to="/" className="text-xl font-bold text-blue-600">
          📅 MECalendar
        </Link>

        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-700">
          <Link to="/events" className="hover:text-blue-600 transition">Events</Link>
          <Link to="/calendar" className="hover:text-blue-600 transition">Calendar</Link>
          {user && <Link to="/chatbot" className="hover:text-blue-600 transition">AI Chat</Link>}
          {user && ["club_secretary", "faculty_coordinator", "admin"].includes(user.role) && (
            <Link to="/dashboard" className="hover:text-blue-600 transition">Dashboard</Link>
          )}
        </div>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <span className="text-sm text-gray-500">{user.name}</span>
              <button onClick={handleLogout} className="text-sm bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition">
                Logout
              </button>
            </>
          ) : (
            <Link to="/login" className="bg-blue-600 text-white px-4 py-1.5 rounded-lg text-sm hover:bg-blue-700 transition">
              Login
            </Link>
          )}
        </div>

        <button className="md:hidden p-2" onClick={() => setOpen(!open)}>
          <span className="text-2xl">{open ? "✕" : "☰"}</span>
        </button>
      </div>

      {open && (
        <div className="md:hidden bg-white border-t border-gray-100 px-4 py-3 flex flex-col gap-3 text-sm">
          <Link to="/events" onClick={() => setOpen(false)}>Events</Link>
          <Link to="/calendar" onClick={() => setOpen(false)}>Calendar</Link>
          {user && <Link to="/chatbot" onClick={() => setOpen(false)}>AI Chat</Link>}
          {user ? (
            <button onClick={handleLogout} className="text-left text-red-600">Logout</button>
          ) : (
            <Link to="/login" onClick={() => setOpen(false)}>Login</Link>
          )}
        </div>
      )}
    </nav>
  );
}
