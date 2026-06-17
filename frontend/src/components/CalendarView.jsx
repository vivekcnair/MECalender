import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { useNavigate } from "react-router-dom";

export default function CalendarView({ events = [] }) {
  const navigate = useNavigate();

  const calEvents = events.map((e) => ({
    id: e._id,
    title: e.title,
    start: e.date,
    end: e.endDate || e.date,
    color: e.category === "technical" ? "#2563eb" :
           e.category === "cultural" ? "#7c3aed" :
           e.category === "sports" ? "#16a34a" : "#d97706",
  }));

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
      <FullCalendar
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "dayGridMonth,timeGridWeek,timeGridDay",
        }}
        events={calEvents}
        eventClick={(info) => navigate(`/events/${info.event.id}`)}
        height="auto"
      />
    </div>
  );
}
