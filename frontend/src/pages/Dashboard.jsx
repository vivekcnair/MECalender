import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import SecretaryDashboard from "./dashboard/SecretaryDashboard";
import FacultyDashboard from "./dashboard/FacultyDashboard";
import AdminDashboard from "./dashboard/AdminDashboard";
import MemberDashboard from "./dashboard/MemberDashboard";

export default function Dashboard() {
  const { user } = useAuth();
  const [hasClubs, setHasClubs] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role === "student") {
      api.get("/clubs").then((r) => {
        const userClubs = r.data.filter((c) => Array.isArray(c.members) && c.members.some((m) => m._id === user?._id));
        setHasClubs(userClubs.length > 0);
      }).catch(() => {
        setHasClubs(false);
      }).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user?._id, user?.role]);

  if (loading) return <div className="p-8 text-center text-gray-400">Loading...</div>;

  if (user?.role === "club_secretary") return <SecretaryDashboard />;
  if (user?.role === "faculty_coordinator") return <FacultyDashboard />;
  if (user?.role === "admin") return <AdminDashboard />;
  if (user?.role === "student" && hasClubs) return <MemberDashboard />;

  return <div className="p-8 text-center text-gray-400">You are not part of any club yet. Contact your club secretary to be added.</div>;
}
