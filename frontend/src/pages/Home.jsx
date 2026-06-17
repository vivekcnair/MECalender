import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import EventCard from "../components/EventCard";

export default function Home() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/events?status=approved")
      .then((res) => setEvents(res.data.slice(0, 6)))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            All MEC Events, One Place
          </h1>
          <p className="text-lg text-blue-100 mb-8">
            Discover workshops, cultural fests, sports events, and more happening at Mar Athanasius Engineering College.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/events" className="bg-white text-blue-600 font-semibold px-6 py-3 rounded-xl hover:bg-blue-50 transition">
              Browse Events
            </Link>
            <Link to="/calendar" className="border border-white text-white font-semibold px-6 py-3 rounded-xl hover:bg-white/10 transition">
              View Calendar
            </Link>
          </div>
        </div>
      </section>

      {/* Upcoming Events */}
      <section className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Upcoming Events</h2>
          <Link to="/events" className="text-blue-600 text-sm hover:underline">View all →</Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl h-64 animate-pulse border border-gray-100" />
            ))}
          </div>
        ) : events.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((e) => <EventCard key={e._id} event={e} />)}
          </div>
        ) : (
          <p className="text-gray-400 text-center py-12">No upcoming events. Check back soon!</p>
        )}
      </section>

      {/* AI Chatbot CTA */}
      <section className="bg-gray-900 text-white py-12 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <p className="text-3xl mb-3">🤖</p>
          <h2 className="text-2xl font-bold mb-2">Ask the AI Assistant</h2>
          <p className="text-gray-400 mb-6">
            "What events are happening this week?" — just ask, and get instant answers.
          </p>
          <Link to="/chatbot" className="bg-blue-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-blue-700 transition">
            Open AI Chat
          </Link>
        </div>
      </section>
    </div>
  );
}
