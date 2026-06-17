import { useState, useEffect } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const INITIAL_FORM = {
  title: "", description: "", date: "", category: "technical",
  registrationLink: "", maxParticipants: "", venue: "", tags: "",
};

export default function MemberDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState("clubs");
  const [clubs, setClubs] = useState([]);
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [venues, setVenues] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [poster, setPoster] = useState(null);
  const [selectedClub, setSelectedClub] = useState(null);
  const [bookingForm, setBookingForm] = useState({ venueId: "", date: "", startTime: "", endTime: "", purpose: "" });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });

  useEffect(() => {
    api.get("/clubs").then((r) => {
      const userClubs = r.data.filter((c) => Array.isArray(c.members) && c.members.some((m) => m._id === user?._id));
      setClubs(userClubs);
      if (userClubs.length === 1) setSelectedClub(userClubs[0]);
    }).catch(() => {});
    api.get("/events").then((r) => setEvents(r.data)).catch(() => {});
    api.get("/bookings").then((r) => setBookings(r.data)).catch(() => {});
    api.get("/venues").then((r) => setVenues(r.data)).catch(() => {});
  }, [user?._id]);

  const notify = (text, type = "success") => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: "", type: "" }), 3500);
  };

  const myEvents = events.filter((e) => e.organizer === user?._id);
  const myBookings = bookings.filter((b) => b.bookedBy?._id === user?._id);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!selectedClub) {
      notify("Select a club first", "error");
      return;
    }
    setLoading(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => v && data.append(k, v));
      data.append("clubId", selectedClub._id);
      if (poster) data.append("poster", poster);
      await api.post("/events", data, { headers: { "Content-Type": "multipart/form-data" } });
      notify("Event proposal submitted for club secretary approval!");
      setForm(INITIAL_FORM);
      setPoster(null);
      const r = await api.get("/events");
      setEvents(r.data);
    } catch (err) {
      notify(err.response?.data?.message || "Failed to submit event", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteEvent = async (id) => {
    if (!confirm("Delete this event proposal?")) return;
    setLoading(true);
    try {
      await api.delete(`/events/${id}`);
      setEvents(events.filter((e) => e._id !== id));
      notify("Event deleted");
    } catch (err) {
      notify(err.response?.data?.message || "Failed to delete event", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleBookingRequest = async (e) => {
    e.preventDefault();
    if (!selectedClub) {
      notify("Select a club first", "error");
      return;
    }
    setLoading(true);
    try {
      await api.post("/bookings", { ...bookingForm, clubId: selectedClub._id });
      notify("Venue booking request submitted for club secretary approval!");
      setBookingForm({ venueId: "", date: "", startTime: "", endTime: "", purpose: "" });
      const r = await api.get("/bookings");
      setBookings(r.data);
    } catch (err) {
      notify(err.response?.data?.message || "Booking request failed", "error");
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "clubs", label: "My Clubs" },
    { id: "events", label: "My Event Proposals" },
    { id: "bookings", label: "Venue Requests" },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Club Member Portal</h1>
      <p className="text-gray-500 text-sm mb-6">Welcome, {user?.name}</p>

      {msg.text && (
        <div className={`px-4 py-2 rounded-lg text-sm mb-4 ${msg.type === "error" ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700"}`}>
          {msg.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6 w-fit">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${tab === t.id ? "bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* My Clubs */}
      {tab === "clubs" && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Clubs</h2>
          {clubs.length === 0 ? (
            <p className="text-gray-400">You haven't been added to any clubs yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {clubs.map((c) => (
                <div key={c._id} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-md transition">
                  <h3 className="text-lg font-semibold text-gray-900">{c.clubName}</h3>
                  <p className="text-sm text-gray-600 mt-1">{c.description}</p>
                  <p className="text-xs text-gray-400 mt-2">Secretary: {c.secretary?.name || "—"}</p>
                  <button
                    onClick={() => {
                      setSelectedClub(c);
                      setTab("events");
                    }}
                    className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition"
                  >
                    Propose Event
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* My Event Proposals */}
      {tab === "events" && (
        <div className="space-y-6">
          {selectedClub && (
            <form onSubmit={handleCreateEvent} className="bg-white rounded-xl border border-gray-100 p-6 space-y-4 max-w-2xl">
              <h2 className="font-semibold text-gray-900 mb-2">Propose Event for {selectedClub.clubName}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Event Title *" required
                  className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 col-span-2" />
                <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Description *" required rows={3}
                  className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 col-span-2 resize-none" />
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Date & Time *</label>
                  <input type="datetime-local" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })}
                    required className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {["technical", "cultural", "sports", "academic", "workshop", "seminar", "other"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Select Venue (optional)</option>
                  {venues.map((v) => <option key={v._id} value={v._id}>{v.name}</option>)}
                </select>
                <input value={form.maxParticipants} onChange={(e) => setForm({ ...form, maxParticipants: e.target.value })}
                  type="number" placeholder="Max Participants"
                  className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                <input value={form.registrationLink} onChange={(e) => setForm({ ...form, registrationLink: e.target.value })}
                  placeholder="External Registration Link"
                  className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 col-span-2" />
                <div className="col-span-2">
                  <label className="text-xs text-gray-500 block mb-1">Event Poster</label>
                  <input type="file" accept="image/*" onChange={(e) => setPoster(e.target.files[0])}
                    className="text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:bg-blue-50 file:text-blue-600 hover:file:bg-blue-100" />
                </div>
              </div>
              <p className="text-xs text-yellow-600 bg-yellow-50 px-3 py-2 rounded-lg">ℹ️ This proposal will be reviewed by your club secretary before being sent to faculty for approval.</p>
              <button type="submit" disabled={loading}
                className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition">
                {loading ? "Submitting..." : "Submit for Secretary Review"}
              </button>
            </form>
          )}

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">My Event Proposals</h3>
            <div className="space-y-3">
              {myEvents.length === 0 && <p className="text-gray-400 text-center py-8">No event proposals yet.</p>}
              {myEvents.map((e) => (
                <div key={e._id} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-semibold text-gray-900">{e.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(e.date).toLocaleDateString()} · {e.category} ·{" "}
                      <span className={`font-medium ${
                        e.status === "approved" ? "text-green-600" :
                        e.status === "rejected" ? "text-red-500" :
                        e.status === "pending_secretary_approval" ? "text-yellow-600" :
                        e.status === "pending_approval" ? "text-blue-600" : "text-gray-600"
                      }`}>{e.status.replace(/_/g, " ")}</span>
                    </p>
                  </div>
                  {["pending_secretary_approval", "draft"].includes(e.status) && (
                    <button onClick={() => handleDeleteEvent(e._id)}
                      className="text-sm text-red-500 hover:text-red-700 px-3 py-1 rounded-lg hover:bg-red-50 transition">
                      Delete
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Venue Requests */}
      {tab === "bookings" && (
        <div className="space-y-6">
          {selectedClub && (
            <form onSubmit={handleBookingRequest} className="bg-white rounded-xl border border-gray-100 p-6 space-y-4 max-w-xl">
              <h2 className="font-semibold text-gray-900">Request Venue for {selectedClub.clubName}</h2>
              <select value={bookingForm.venueId} onChange={(e) => setBookingForm({ ...bookingForm, venueId: e.target.value })}
                required className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Select Venue *</option>
                {venues.map((v) => <option key={v._id} value={v._id}>{v.name} (cap: {v.capacity})</option>)}
              </select>
              <input type="date" value={bookingForm.date} onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })}
                required className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-500 block mb-1">Start Time</label>
                  <input type="time" value={bookingForm.startTime} onChange={(e) => setBookingForm({ ...bookingForm, startTime: e.target.value })}
                    required className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">End Time</label>
                  <input type="time" value={bookingForm.endTime} onChange={(e) => setBookingForm({ ...bookingForm, endTime: e.target.value })}
                    required className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <input value={bookingForm.purpose} onChange={(e) => setBookingForm({ ...bookingForm, purpose: e.target.value })}
                placeholder="Event Name / Purpose"
                className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              <p className="text-xs text-yellow-600 bg-yellow-50 px-3 py-2 rounded-lg">ℹ️ This booking request will be reviewed by your club secretary, then by faculty for final approval.</p>
              <button type="submit" disabled={loading}
                className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition">
                {loading ? "Requesting..." : "Request Booking"}
              </button>
            </form>
          )}

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">My Booking Requests</h3>
            <div className="space-y-2">
              {myBookings.map((b) => (
                <div key={b._id} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{b.venueId?.name || b.clubId?.clubName}</p>
                    <p className="text-xs text-gray-400">{new Date(b.date).toLocaleDateString()} · {b.startTime} – {b.endTime}</p>
                  </div>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                    b.status === "approved" ? "bg-green-100 text-green-700" :
                    b.status === "rejected" ? "bg-red-100 text-red-600" :
                    b.status === "pending_secretary_approval" ? "bg-yellow-100 text-yellow-700" :
                    b.status === "pending_approval" ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-600"
                  }`}>{b.status.replace(/_/g, " ")}</span>
                </div>
              ))}
              {myBookings.length === 0 && <p className="text-gray-400 text-sm">No booking requests yet.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
