import { useState, useEffect } from "react";
import api from "../services/api";
import CalendarView from "../components/CalendarView";

export default function Calendar() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/events?status=approved")
      .then((res) => setEvents(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Event Calendar</h1>
        <p className="text-gray-500 mt-1">Click any event to see its details</p>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl h-[600px] animate-pulse border border-gray-100" />
      ) : (
        <CalendarView events={events} />
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mt-4">
        {[
          { color: "bg-blue-500", label: "Technical" },
          { color: "bg-purple-500", label: "Cultural" },
          { color: "bg-green-500", label: "Sports" },
          { color: "bg-yellow-500", label: "Other" },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-1.5">
            <div className={`w-3 h-3 rounded-full ${item.color}`} />
            <span className="text-sm text-gray-500">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
