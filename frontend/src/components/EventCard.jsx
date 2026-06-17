import { Link } from "react-router-dom";

const categoryColors = {
  technical: "bg-blue-100 text-blue-700",
  cultural: "bg-purple-100 text-purple-700",
  sports: "bg-green-100 text-green-700",
  academic: "bg-yellow-100 text-yellow-700",
  workshop: "bg-orange-100 text-orange-700",
  seminar: "bg-teal-100 text-teal-700",
  other: "bg-gray-100 text-gray-700",
};

export default function EventCard({ event }) {
  const date = new Date(event.date);
  return (
    <Link to={`/events/${event._id}`} className="block bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition overflow-hidden">
      {event.poster ? (
        <img src={`http://localhost:5000${event.poster}`} alt={event.title} className="w-full h-40 object-cover" />
      ) : (
        <div className="w-full h-40 bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-4xl">
          📅
        </div>
      )}
      <div className="p-4">
        <div className="flex items-center justify-between mb-2">
          <span className={`text-xs px-2 py-1 rounded-full font-medium ${categoryColors[event.category] || categoryColors.other}`}>
            {event.category}
          </span>
          <span className="text-xs text-gray-400">
            {date.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
          </span>
        </div>
        <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2">{event.title}</h3>
        <p className="text-xs text-gray-500">{event.clubId?.clubName || "MEC"}</p>
        {event.venue && (
          <p className="text-xs text-gray-400 mt-1">📍 {event.venue?.name}</p>
        )}
      </div>
    </Link>
  );
}
