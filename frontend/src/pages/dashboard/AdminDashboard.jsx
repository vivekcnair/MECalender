import { useState, useEffect } from "react";
import api from "../../services/api";

export default function AdminDashboard() {
  const [stats, setStats] = useState({ users: 0, events: 0, clubs: 0, venues: 0 });
  const [users, setUsers] = useState([]);
  const [venues, setVenues] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [tab, setTab] = useState("overview");
  const [venueForm, setVenueForm] = useState({ name: "", capacity: "", location: "", facilities: "" });
  const [clubForm, setClubForm] = useState({ clubName: "", description: "", category: "technical", secretaryEmail: "" });
  const [msg, setMsg] = useState({ text: "", type: "" });

  const notify = (text, type = "success") => {
    setMsg({ text, type });
    setTimeout(() => setMsg({ text: "", type: "" }), 3000);
  };

  useEffect(() => {
    Promise.all([
      api.get("/users"),
      api.get("/events"),
      api.get("/clubs"),
      api.get("/venues"),
    ]).then(([u, e, c, v]) => {
      setUsers(u.data);
      setClubs(c.data);
      setVenues(v.data);
      setStats({ users: u.data.length, events: e.data.length, clubs: c.data.length, venues: v.data.length });
    }).catch(console.error);
  }, []);

  const createVenue = async (e) => {
    e.preventDefault();
    try {
      const facilities = venueForm.facilities.split(",").map((f) => f.trim()).filter(Boolean);
      await api.post("/venues", { ...venueForm, facilities });
      notify("Venue created!");
      const r = await api.get("/venues"); setVenues(r.data);
      setVenueForm({ name: "", capacity: "", location: "", facilities: "" });
    } catch (err) {
      notify(err.response?.data?.message || "Failed", "error");
    }
  };

  const createClub = async (e) => {
    e.preventDefault();
    try {
      await api.post("/clubs", clubForm);
      notify("Club created!");
      const r = await api.get("/clubs"); setClubs(r.data);
      setClubForm({ clubName: "", description: "", category: "technical", secretaryEmail: "" });
    } catch (err) {
      notify(err.response?.data?.message || "Failed", "error");
    }
  };

  const statCards = [
    { label: "Total Users", value: stats.users, color: "bg-blue-50 text-blue-700", icon: "👤" },
    { label: "Total Events", value: stats.events, color: "bg-green-50 text-green-700", icon: "📅" },
    { label: "Clubs", value: stats.clubs, color: "bg-purple-50 text-purple-700", icon: "🏛️" },
    { label: "Venues", value: stats.venues, color: "bg-orange-50 text-orange-700", icon: "📍" },
  ];

  const tabs = ["overview", "users", "venues", "clubs"];

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Admin Dashboard</h1>

      {msg.text && (
        <div className={`px-4 py-2 rounded-lg text-sm mb-4 ${msg.type === "error" ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700"}`}>
          {msg.text}
        </div>
      )}

      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mb-6 w-fit">
        {tabs.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition ${tab === t ? "bg-white shadow-sm text-gray-900" : "text-gray-500"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((s) => (
            <div key={s.label} className={`${s.color} rounded-xl p-5 border border-transparent`}>
              <p className="text-3xl mb-1">{s.icon}</p>
              <p className="text-3xl font-bold">{s.value}</p>
              <p className="text-sm font-medium mt-1 opacity-75">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {tab === "users" && (
        <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs uppercase">
              <tr>
                <th className="px-4 py-3 text-left">Name</th>
                <th className="px-4 py-3 text-left">Email</th>
                <th className="px-4 py-3 text-left">Role</th>
                <th className="px-4 py-3 text-left">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.map((u) => (
                <tr key={u._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{u.name}</td>
                  <td className="px-4 py-3 text-gray-500">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full text-xs">{u.role}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-400">{new Date(u.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "venues" && (
        <div className="space-y-6">
          <form onSubmit={createVenue} className="bg-white rounded-xl border border-gray-100 p-6 space-y-4 max-w-lg">
            <h2 className="font-semibold text-gray-900">Add Venue</h2>
            <input value={venueForm.name} onChange={(e) => setVenueForm({ ...venueForm, name: e.target.value })}
              placeholder="Venue Name *" required
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input value={venueForm.capacity} onChange={(e) => setVenueForm({ ...venueForm, capacity: e.target.value })}
              placeholder="Capacity *" type="number" required
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input value={venueForm.location} onChange={(e) => setVenueForm({ ...venueForm, location: e.target.value })}
              placeholder="Location (e.g. Main Block, Ground Floor)"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <input value={venueForm.facilities} onChange={(e) => setVenueForm({ ...venueForm, facilities: e.target.value })}
              placeholder="Facilities (comma-separated: projector, AC, whiteboard)"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <button type="submit" className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 transition">
              Add Venue
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {venues.map((v) => (
              <div key={v._id} className="bg-white rounded-xl border border-gray-100 p-4">
                <p className="font-semibold text-gray-900">{v.name}</p>
                <p className="text-sm text-gray-500 mt-0.5">Capacity: {v.capacity}</p>
                {v.location && <p className="text-xs text-gray-400 mt-0.5">📍 {v.location}</p>}
                {v.facilities?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {v.facilities.map((f) => (
                      <span key={f} className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">{f}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "clubs" && (
        <div className="space-y-6">
          <form onSubmit={createClub} className="bg-white rounded-xl border border-gray-100 p-6 space-y-4 max-w-lg">
            <h2 className="font-semibold text-gray-900">Add Club</h2>
            <input value={clubForm.clubName} onChange={(e) => setClubForm({ ...clubForm, clubName: e.target.value })}
              placeholder="Club Name *" required
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <textarea value={clubForm.description} onChange={(e) => setClubForm({ ...clubForm, description: e.target.value })}
              placeholder="Description" rows={2}
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
            <input value={clubForm.secretaryEmail} onChange={(e) => setClubForm({ ...clubForm, secretaryEmail: e.target.value })}
              type="email" placeholder="Secretary Email (optional)"
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            <select value={clubForm.category} onChange={(e) => setClubForm({ ...clubForm, category: e.target.value })}
              className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {["technical", "cultural", "sports", "academic", "other"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <button type="submit" className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-semibold hover:bg-blue-700 transition">
              Add Club
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {clubs.map((c) => (
              <div key={c._id} className="bg-white rounded-xl border border-gray-100 p-4">
                <p className="font-semibold text-gray-900">{c.clubName}</p>
                <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full capitalize">{c.category}</span>
                {c.description && <p className="text-sm text-gray-500 mt-2 line-clamp-2">{c.description}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
