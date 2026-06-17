import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function EventDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bookmarked, setBookmarked] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    api.get(`/events/${id}`)
      .then((res) => setEvent(res.data))
      .catch(() => navigate("/events"))
      .finally(() => setLoading(false));

    if (user) {
      api.get("/users/bookmarks").then((res) => {
        setBookmarked(res.data.some((e) => e._id === id));
      }).catch(() => {});
    }
  }, [id, user]);

  const handleBookmark = async () => {
    if (!user) return navigate("/login");
    await api.patch(`/users/bookmark/${id}`);
    setBookmarked(!bookmarked);
  };

  if (loading) return (
    <div className="max-w-4xl mx-auto px-4 py-8 animate-pulse">
      <div className="h-64 bg-gray-200 rounded-xl mb-6" />
      <div className="h-8 bg-gray-200 rounded w-2/3 mb-3" />
      <div className="h-4 bg-gray-200 rounded w-1/3" />
    </div>
  );

  if (!event) return null;

  const date = new Date(event.date);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {event.poster ? (
        <img src={`http://localhost:5000${event.poster}`} alt={event.title} className="w-full h-72 object-cover rounded-2xl mb-6" />
      ) : (
        <div className="w-full h-72 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl mb-6 flex items-center justify-center text-6xl">
          📅
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <span className="text-xs font-medium bg-blue-100 text-blue-700 px-2 py-1 rounded-full capitalize">
            {event.category}
          </span>
          <h1 className="text-3xl font-bold text-gray-900 mt-2">{event.title}</h1>
          <p className="text-gray-500 mt-1">{event.clubId?.clubName}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleBookmark}
            className={`px-4 py-2 rounded-lg text-sm border transition ${
              bookmarked ? "bg-yellow-50 border-yellow-300 text-yellow-700" : "border-gray-200 text-gray-600 hover:bg-gray-50"
            }`}
          >
            {bookmarked ? "★ Saved" : "☆ Save"}
          </button>
        </div>
      </div>

      {msg && (
        <p className={`px-4 py-2 rounded-lg text-sm mb-4 ${msg.includes("Success") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"}`}>
          {msg}
        </p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-gray-50 rounded-xl p-4">
          <p className="text-xs text-gray-400 mb-1">Date & Time</p>
          <p className="font-semibold text-gray-900">
            {date.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
          <p className="text-sm text-gray-500">{date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</p>
        </div>
        <div className="bg-gray-50 rounded-xl p-4">
          <p className="text-xs text-gray-400 mb-1">Venue</p>
          <p className="font-semibold text-gray-900">{event.venue?.name || "TBD"}</p>
          {event.venue?.capacity && <p className="text-sm text-gray-500">Capacity: {event.venue.capacity}</p>}
        </div>
        <div className="bg-gray-50 rounded-xl p-4">
          <p className="text-xs text-gray-400 mb-1">Organizer</p>
          <p className="font-semibold text-gray-900">{event.organizer?.name || "—"}</p>
          <p className="text-sm text-gray-500">{event.organizer?.email || ""}</p>
        </div>
      </div>

      <div className="prose max-w-none">
        <h2 className="text-xl font-bold text-gray-900 mb-3">About this Event</h2>
        <p className="text-gray-600 leading-relaxed whitespace-pre-line">{event.description}</p>
      </div>

      {event.registrationLink && (
        <div className="mt-8">
          <a
            href={event.registrationLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block bg-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-indigo-700 transition"
          >
            External Registration →
          </a>
        </div>
      )}
    </div>
  );
}
