import { useState, useEffect } from "react";
import api from "../../services/api";

const INITIAL_CLUB_FORM = {
  clubName: "",
  description: "",
  category: "technical",
  secretaryEmail: "",
};

export default function FacultyDashboard() {
  const [pendingEvents, setPendingEvents] = useState([]);
  const [pendingBookings, setPendingBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [venues, setVenues] = useState([]);
  const [studentEmail, setStudentEmail] = useState("");
  const [venueForm, setVenueForm] = useState({ name: "", capacity: "", location: "", facilities: "" });
  const [tab, setTab] = useState("events");
  const [clubForm, setClubForm] = useState(INITIAL_CLUB_FORM);
  const [msg, setMsg] = useState({ text: "", type: "" });

  const notify = (text, type = "success") => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: "", type: "" }), 3000);
  };

  useEffect(() => {
    api.get("/events?status=pending_approval").then((r) => setPendingEvents(r.data)).catch(() => {});
    api.get("/bookings").then((r) =>
      setPendingBookings(r.data.filter((b) => b.status === "pending"))
    ).catch(() => {});
    api.get("/users").then((r) => setUsers(r.data)).catch(() => {});
    api.get("/venues").then((r) => setVenues(r.data)).catch(() => {});
  }, []);

  const createClub = async (e) => {
    e.preventDefault();
    try {
      await api.post("/clubs", clubForm);
      setClubForm(INITIAL_CLUB_FORM);
      notify("Club created successfully!");
    } catch (err) {
      notify(err.response?.data?.message || "Failed to create club", "error");
    }
  };

  const approveEvent = async (id) => {
    await api.patch(`/events/${id}/approve`);
    setPendingEvents(pendingEvents.filter((e) => e._id !== id));
    notify("Event approved!");
  };

  const approveBooking = async (id) => {
    await api.patch(`/bookings/${id}/approve`);
    setPendingBookings(pendingBookings.filter((b) => b._id !== id));
    notify("Booking approved!");
  };

  const promoteToFaculty = async (id) => {
    try {
      await api.patch(`/users/${id}/role`, { role: "faculty_coordinator" });
      notify("Student upgraded to faculty coordinator");
      setUsers(users.map((u) => (u._id === id ? { ...u, role: "faculty_coordinator" } : u)));
    } catch (err) {
      notify(err.response?.data?.message || "Promotion failed", "error");
    }
  };

  const promoteByEmail = async (e) => {
    e.preventDefault();
    if (!studentEmail) {
      notify("Enter a student email", "error");
      return;
    }
    try {
      await api.patch("/users/role", { email: studentEmail, role: "faculty_coordinator" });
      notify("Student upgraded to faculty coordinator");
      setUsers(users.map((u) => u.email === studentEmail.toLowerCase() ? { ...u, role: "faculty_coordinator" } : u));
      setStudentEmail("");
    } catch (err) {
      notify(err.response?.data?.message || "Promotion failed", "error");
    }
  };

  const createVenue = async (e) => {
    e.preventDefault();
    try {
      const facilities = venueForm.facilities.split(",").map((f) => f.trim()).filter(Boolean);
      await api.post("/venues", { ...venueForm, facilities });
      notify("Venue added successfully!");
      setVenueForm({ name: "", capacity: "", location: "", facilities: "" });
      const r = await api.get("/venues");
      setVenues(r.data);
    } catch (err) {
      notify(err.response?.data?.message || "Failed to add venue", "error");
    }
  };

  const rejectBooking = async (id) => {
    const reason = prompt("Reason for rejection:");
    if (!reason) return;
    await api.patch(`/bookings/${id}/reject`, { reason });
    setPendingBookings(pendingBookings.filter((b) => b._id !== id));
    notify("Booking rejected", "error");
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Faculty Coordinator Dashboard</h1>
      <p className="text-gray-500 text-sm mb-6">Review and approve events and venue bookings</p>

      {msg.text && (
        <div className={`px-4 py-2 rounded-lg text-sm mb-4 ${msg.type === "error" ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700"}`}>
          {msg.text}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-4">
          <p className="text-2xl font-bold text-yellow-700">{pendingEvents.length}</p>
          <p className="text-sm text-yellow-600">Events Awaiting Approval</p>
        </div>
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
          <p className="text-2xl font-bold text-blue-700">{pendingBookings.length}</p>
          <p className="text-sm text-blue-600">Booking Requests Pending</p>
        </div>
      </div>

      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6 w-fit">
        {['events', 'bookings', 'students', 'venues', 'create-club'].map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition ${tab === t ? "bg-white shadow-sm text-gray-900" : "text-gray-500"}`}>
            {t === 'create-club' ? 'Create Club' : t}
          </button>
        ))}
      </div>

      {tab === "events" && (
        <div className="space-y-3">
          {pendingEvents.length === 0 && (
            <p className="text-gray-400 text-center py-12">No events pending approval.</p>
          )}
          {pendingEvents.map((e) => (
            <div key={e._id} className="bg-white rounded-xl border border-gray-100 p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-gray-900">{e.title}</p>
                  <p className="text-sm text-gray-500 mt-0.5">{e.clubId?.clubName} · {new Date(e.date).toLocaleDateString()}</p>
                  <p className="text-sm text-gray-600 mt-2 line-clamp-2">{e.description}</p>
                </div>
                <button onClick={() => approveEvent(e._id)}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-green-700 transition whitespace-nowrap">
                  Approve
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "bookings" && (
        <div className="space-y-3">
          {pendingBookings.length === 0 && (
            <p className="text-gray-400 text-center py-12">No booking requests pending.</p>
          )}
          {pendingBookings.map((b) => (
            <div key={b._id} className="bg-white rounded-xl border border-gray-100 p-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-gray-900">{b.venueId?.name}</p>
                  <p className="text-sm text-gray-500">{new Date(b.date).toLocaleDateString()} · {b.startTime} – {b.endTime}</p>
                  <p className="text-xs text-gray-400 mt-0.5">Requested by: {b.bookedBy?.name}</p>
                  {b.purpose && <p className="text-sm text-gray-600 mt-1">Purpose: {b.purpose}</p>}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => approveBooking(b._id)}
                    className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-700 transition">
                    Approve
                  </button>
                  <button onClick={() => rejectBooking(b._id)}
                    className="bg-red-100 text-red-600 px-3 py-1.5 rounded-lg text-sm hover:bg-red-200 transition">
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "students" && (
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-900 mb-4">Upgrade Students to Faculty</h2>
            <form onSubmit={promoteByEmail} className="grid gap-3 sm:grid-cols-[1fr_auto] mb-4">
              <input value={studentEmail} onChange={(e) => setStudentEmail(e.target.value)}
                type="email" placeholder="Student email to promote" required
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <button type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition">
                Promote by Email
              </button>
            </form>
            {users.filter((u) => u.role === "student").length === 0 ? (
              <p className="text-gray-500">No student accounts available to upgrade.</p>
            ) : (
              <div className="space-y-3">
                {users.filter((u) => u.role === "student").map((u) => (
                  <div key={u._id} className="flex items-center justify-between gap-4 bg-gray-50 rounded-lg p-4">
                    <div>
                      <p className="font-medium text-gray-900">{u.name}</p>
                      <p className="text-sm text-gray-500">{u.email}</p>
                    </div>
                    <button onClick={() => promoteToFaculty(u._id)}
                      className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition">
                      Promote to Faculty
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {tab === "venues" && (
        <div className="space-y-6">
          <form onSubmit={createVenue} className="bg-white rounded-xl border border-gray-100 p-6 space-y-4 max-w-2xl">
            <h2 className="font-semibold text-gray-900 mb-2">Add Venue</h2>
            <input value={venueForm.name} onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })}
              placeholder="Venue Name *" required
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input value={venueForm.capacity} onChange={(e) => setVenueForm({ ...venueForm, capacity: e.target.value })}
              placeholder="Capacity *" type="number" required
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input value={venueForm.location} onChange={(e) => setVenueForm({ ...venueForm, location: e.target.value })}
              placeholder="Location"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input value={venueForm.facilities} onChange={(e) => setVenueForm({ ...venueForm, facilities: e.target.value })}
              placeholder="Facilities (comma-separated)"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <button type="submit"
              className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 transition">
              Add Venue
            </button>
          </form>

          <div className="space-y-3">
            {venues.length === 0 ? (
              <p className="text-gray-500">No venues created yet.</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {venues.map((v) => (
                  <div key={v._id} className="bg-white rounded-xl border border-gray-100 p-4">
                    <p className="font-semibold text-gray-900">{v.name}</p>
                    <p className="text-sm text-gray-500">Capacity: {v.capacity}</p>
                    {v.location && <p className="text-sm text-gray-500">Location: {v.location}</p>}
                    {v.facilities?.length > 0 && (
                      <p className="text-xs text-gray-400 mt-2">Facilities: {v.facilities.join(", ")}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      {tab === "create-club" && (
        <form onSubmit={createClub} className="bg-white rounded-xl border border-gray-100 p-6 space-y-4 max-w-2xl">
          <h2 className="font-semibold text-gray-900 mb-2">Create New Club</h2>
          <input value={clubForm.clubName} onChange={(e) => setClubForm({ ...clubForm, clubName: e.target.value })}
            placeholder="Club Name *" required
            className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <textarea value={clubForm.description} onChange={(e) => setClubForm({ ...clubForm, description: e.target.value })}
            placeholder="Description" rows={3}
            className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          <input value={clubForm.secretaryEmail} onChange={(e) => setClubForm({ ...clubForm, secretaryEmail: e.target.value })}
            type="email" placeholder="Secretary Email (optional)"
            className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          <select value={clubForm.category} onChange={(e) => setClubForm({ ...clubForm, category: e.target.value })}
            className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            {['technical', 'cultural', 'sports', 'academic', 'other'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button type="submit"
            className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 transition">
            Add Club
          </button>
        </form>
      )}
    </div>
  );
}
