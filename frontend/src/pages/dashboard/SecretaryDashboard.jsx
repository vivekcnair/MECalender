import { useState, useEffect } from "react";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const INITIAL_FORM = {
  title: "", description: "", date: "", category: "technical",
  registrationLink: "", registrationDeadline: "", maxParticipants: "",
  clubId: "", venue: "", tags: "",
};

export default function SecretaryDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState("events");
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [venues, setVenues] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [poster, setPoster] = useState(null);
  const [bookingForm, setBookingForm] = useState({ venueId: "", date: "", startTime: "", endTime: "", purpose: "" });
  const [transferEmail, setTransferEmail] = useState("");
  const [transferClubId, setTransferClubId] = useState("");
  const [selectedClubId, setSelectedClubId] = useState("");
  const [memberEmail, setMemberEmail] = useState("");
  const [memberClubId, setMemberClubId] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });

  useEffect(() => {
    api.get("/events").then((r) => setEvents(r.data)).catch(() => {});
    api.get("/bookings").then((r) => setBookings(r.data)).catch(() => {});
    api.get("/venues").then((r) => setVenues(r.data)).catch(() => {});
    api.get("/clubs").then((r) => setClubs(r.data)).catch(() => {});
  }, []);

  const notify = (text, type = "success") => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: "", type: "" }), 3500);
  };

  const myClubs = clubs.filter((c) => c.secretary?._id === user?._id);
  const selectedClub = myClubs.find((c) => c._id === (selectedClubId || transferClubId || memberClubId)) || myClubs[0] || clubs.find((c) => c._id === user?.clubId);
  const currentClubId = selectedClub?._id || user?.clubId;
  const currentClubName = selectedClub?.clubName || (user?.clubId ? "Assigned club" : null);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!currentClubId) {
      notify("You must be assigned as club secretary before creating events", "error");
      return;
    }
    setLoading(true);
    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => v && data.append(k, v));
      data.append("clubId", currentClubId);
      if (poster) data.append("poster", poster);
      await api.post("/events", data, { headers: { "Content-Type": "multipart/form-data" } });
      notify("Event submitted for approval!");
      setForm(INITIAL_FORM); setPoster(null);
      const r = await api.get("/events"); setEvents(r.data);
    } catch (err) {
      notify(err.response?.data?.message || "Failed to create event", "error");
    } finally { setLoading(false); }
  };

  const handleDeleteEvent = async (id) => {
    if (!confirm("Delete this event?")) return;
    await api.delete(`/events/${id}`);
    setEvents(events.filter((e) => e._id !== id));
    notify("Event deleted");
  };

  const handleBookingRequest = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/bookings", bookingForm);
      notify("Booking request submitted!");
      setBookingForm({ venueId: "", date: "", startTime: "", endTime: "", purpose: "" });
      const r = await api.get("/bookings"); setBookings(r.data);
    } catch (err) {
      notify(err.response?.data?.message || "Booking failed", "error");
    } finally { setLoading(false); }
  };

  const transferSecretary = async (e) => {
    e.preventDefault();
    const selectedClubId = transferClubId || myClubs[0]?._id;
    if (!selectedClubId || !transferEmail) {
      notify("Select a club and enter a student email", "error");
      return;
    }
    setLoading(true);
    try {
      await api.post(`/clubs/${selectedClubId}/transfer-secretary`, { newSecretaryEmail: transferEmail });
      notify("Secretary position transferred successfully!");
      setTransferEmail("");
      setTransferClubId("");
      const r = await api.get("/clubs");
      setClubs(r.data);
    } catch (err) {
      notify(err.response?.data?.message || "Transfer failed", "error");
    } finally {
      setLoading(false);
    }
  };

  const addClubMember = async (e) => {
    e.preventDefault();
    const selectedClubId = memberClubId || myClubs[0]?._id;
    if (!selectedClubId || !memberEmail) {
      notify("Select a club and enter a member email", "error");
      return;
    }
    setLoading(true);
    try {
      await api.post(`/clubs/${selectedClubId}/members`, { memberEmail });
      notify("Member added to club successfully!");
      setMemberEmail("");
      const r = await api.get("/clubs");
      setClubs(r.data);
    } catch (err) {
      notify(err.response?.data?.message || "Add member failed", "error");
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "events", label: "My Events" },
    { id: "create", label: "+ Create Event" },
    { id: "bookings", label: "Venue Bookings" },
    { id: "members", label: "Members" },
    { id: "transfer", label: "Transfer Secretary" },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Club Secretary Dashboard</h1>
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

      {/* My Events */}
      {tab === "events" && (
        <div className="space-y-3">
          {events.length === 0 && <p className="text-gray-400 text-center py-12">No events yet. Create your first one!</p>}
          {events.map((e) => (
            <div key={e._id} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center justify-between gap-4">
              <div>
                <p className="font-semibold text-gray-900">{e.title}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {new Date(e.date).toLocaleDateString()} · {e.category} ·{" "}
                  <span className={`font-medium ${
                    e.status === "approved" ? "text-green-600" :
                    e.status === "rejected" ? "text-red-500" : "text-yellow-600"
                  }`}>{e.status}</span>
                </p>
              </div>
              <button onClick={() => handleDeleteEvent(e._id)}
                className="text-sm text-red-500 hover:text-red-700 px-3 py-1 rounded-lg hover:bg-red-50 transition">
                Delete
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Create Event */}
      {tab === "create" && (
        <form onSubmit={handleCreateEvent} className="bg-white rounded-xl border border-gray-100 p-6 space-y-4 max-w-2xl">
          <h2 className="font-semibold text-gray-900 mb-2">New Event</h2>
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
            <div className="col-span-2">
              <label className="text-xs text-gray-500 block mb-1">Club *</label>
              {myClubs.length > 1 ? (
                <select value={selectedClubId || currentClubId} onChange={(e) => setSelectedClubId(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
                  <option value="" disabled>Select your club</option>
                  {myClubs.map((c) => (
                    <option key={c._id} value={c._id}>{c.clubName}</option>
                  ))}
                </select>
              ) : (
                <div className="border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-700 bg-gray-50">
                  {currentClubName || "No club assigned yet"}
                </div>
              )}
              {!currentClubName && (
                <p className="text-xs text-red-500 mt-2">You need to be assigned as a club secretary before submitting events.</p>
              )}
            </div>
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
          <button type="submit" disabled={loading || !currentClubId}
            className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition">
            {loading ? "Submitting..." : "Submit for Approval"}
          </button>
        </form>
      )}

      {/* Venue Bookings */}
      {tab === "bookings" && (
        <div className="space-y-6">
          <form onSubmit={handleBookingRequest} className="bg-white rounded-xl border border-gray-100 p-6 space-y-4 max-w-xl">
            <h2 className="font-semibold text-gray-900">Request Venue Booking</h2>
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
              placeholder="Purpose / Event name"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <button type="submit" disabled={loading}
              className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition">
              {loading ? "Requesting..." : "Request Booking"}
            </button>
          </form>

          <div>
            <h3 className="font-semibold text-gray-900 mb-3">My Booking Requests</h3>
            <div className="space-y-2">
              {bookings.map((b) => (
                <div key={b._id} className="bg-white rounded-xl border border-gray-100 p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">{b.venueId?.name}</p>
                    <p className="text-xs text-gray-400">{new Date(b.date).toLocaleDateString()} · {b.startTime} – {b.endTime}</p>
                  </div>
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${
                    b.status === "approved" ? "bg-green-100 text-green-700" :
                    b.status === "rejected" ? "bg-red-100 text-red-600" : "bg-yellow-100 text-yellow-700"
                  }`}>{b.status}</span>
                </div>
              ))}
              {bookings.length === 0 && <p className="text-gray-400 text-sm">No booking requests yet.</p>}
            </div>
          </div>
        </div>
      )}

      {tab === "members" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-100 p-6 max-w-2xl">
            <h2 className="font-semibold text-gray-900 mb-4">Club Members</h2>
            {myClubs.length === 0 ? (
              <p className="text-gray-500">You are not the secretary of any club yet.</p>
            ) : (
              <>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Club</label>
                    <select value={memberClubId || myClubs[0]._id} onChange={(e) => setMemberClubId(e.target.value)}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                      {myClubs.map((c) => (
                        <option key={c._id} value={c._id}>{c.clubName}</option>
                      ))}
                    </select>
                  </div>
                  <form onSubmit={addClubMember} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">New Member Email</label>
                      <input value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)}
                        type="email" placeholder="student@example.com" required
                        className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                      <p className="text-xs text-gray-500 mt-1">Members can request venue bookings and propose events for your club.</p>
                    </div>
                    <button type="submit" disabled={loading}
                      className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition">
                      {loading ? "Adding member..." : "Add Club Member"}
                    </button>
                  </form>
                </div>

                <div className="mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Club Members</h3>
                  <div className="space-y-3">
                    {(selectedClub?.members || []).map((member) => (
                      <div key={member._id} className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                        <p className="font-medium text-gray-900">{member.name}</p>
                        <p className="text-sm text-gray-500">{member.email}</p>
                        <p className="text-xs text-gray-400">{member.role}</p>
                      </div>
                    ))}
                    {selectedClub?.members?.length === 0 && <p className="text-gray-400">No members added yet.</p>}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {tab === "transfer" && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-100 p-6 max-w-2xl">
            <h2 className="font-semibold text-gray-900 mb-4">Transfer Club Secretary Position</h2>
            {myClubs.length === 0 ? (
              <p className="text-gray-500">You are not the secretary of any club yet.</p>
            ) : (
              <form onSubmit={transferSecretary} className="space-y-4">
                <label className="block text-sm font-medium text-gray-700">Club</label>
                <select value={transferClubId || myClubs[0]._id} onChange={(e) => setTransferClubId(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {myClubs.map((c) => (
                    <option key={c._id} value={c._id}>{c.clubName}</option>
                  ))}
                </select>

                <div>
                  <label className="block text-sm font-medium text-gray-700">New Secretary Email</label>
                  <input value={transferEmail} onChange={(e) => setTransferEmail(e.target.value)}
                    type="email" placeholder="student@example.com" required
                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  <p className="text-xs text-gray-500 mt-1">Enter the email of the student who will become the new secretary.</p>
                </div>

                <button type="submit" disabled={loading}
                  className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition">
                  {loading ? "Transferring..." : "Transfer Secretary Role"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
