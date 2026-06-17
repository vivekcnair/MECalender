const { DynamicTool } = require("@langchain/core/tools");
const Event = require("../models/Event");
const Venue = require("../models/Venue");

const getEventsByDate = new DynamicTool({
  name: "getEventsByDate",
  description: "Get events on a specific date. Input: ISO date string like '2024-06-20'",
  func: async (dateStr) => {
    const date = new Date(dateStr);
    const start = new Date(date); start.setHours(0, 0, 0, 0);
    const end = new Date(date); end.setHours(23, 59, 59, 999);
    const events = await Event.find({ date: { $gte: start, $lte: end }, status: "approved" })
      .populate("venue", "name").populate("clubId", "clubName");
    if (!events.length) return `No events found on ${dateStr}`;
    return events.map((e) =>
      `${e.title} by ${e.clubId?.clubName} at ${e.venue?.name || "TBD"} (${new Date(e.date).toLocaleTimeString()})`
    ).join("\n");
  },
});

const getEventsByClub = new DynamicTool({
  name: "getEventsByClub",
  description: "Get upcoming events by club name. Input: club name string",
  func: async (clubName) => {
    const Club = require("../models/Club");
    const club = await Club.findOne({ clubName: { $regex: clubName, $options: "i" } });
    if (!club) return `No club found with name: ${clubName}`;
    const events = await Event.find({ clubId: club._id, date: { $gte: new Date() }, status: "approved" })
      .populate("venue", "name").sort({ date: 1 }).limit(5);
    if (!events.length) return `No upcoming events for ${clubName}`;
    return events.map((e) =>
      `${e.title} on ${new Date(e.date).toLocaleDateString()} at ${e.venue?.name || "TBD"}`
    ).join("\n");
  },
});

const getVenueSchedule = new DynamicTool({
  name: "getVenueSchedule",
  description: "Get the schedule for a venue. Input: venue name",
  func: async (venueName) => {
    const venue = await Venue.findOne({ name: { $regex: venueName, $options: "i" } });
    if (!venue) return `No venue found: ${venueName}`;
    const events = await Event.find({
      venue: venue._id, date: { $gte: new Date() }, status: "approved"
    }).sort({ date: 1 }).limit(5);
    if (!events.length) return `No upcoming events at ${venueName}`;
    return events.map((e) =>
      `${e.title} on ${new Date(e.date).toLocaleDateString()}`
    ).join("\n");
  },
});

const getUpcomingEvents = new DynamicTool({
  name: "getUpcomingEvents",
  description: "Get upcoming events, optionally filtered by category. Input: category or 'all'",
  func: async (category) => {
    const filter = { date: { $gte: new Date() }, status: "approved" };
    if (category && category !== "all") filter.category = category.toLowerCase();
    const events = await Event.find(filter)
      .populate("clubId", "clubName").populate("venue", "name")
      .sort({ date: 1 }).limit(10);
    if (!events.length) return "No upcoming events found";
    return events.map((e) =>
      `${e.title} — ${new Date(e.date).toLocaleDateString()} at ${e.venue?.name || "TBD"} (${e.clubId?.clubName})`
    ).join("\n");
  },
});

const getEventDetails = new DynamicTool({
  name: "getEventDetails",
  description: "Get details of a specific event by name. Input: event title or keywords",
  func: async (title) => {
    const event = await Event.findOne({
      title: { $regex: title, $options: "i" }, status: "approved"
    }).populate("clubId", "clubName").populate("venue", "name capacity");
    if (!event) return `No event found matching: ${title}`;
    return `${event.title}\nDate: ${new Date(event.date).toLocaleString()}\nVenue: ${event.venue?.name || "TBD"}\nClub: ${event.clubId?.clubName}\nDescription: ${event.description}\nCategory: ${event.category}`;
  },
});

module.exports = [getEventsByDate, getEventsByClub, getVenueSchedule, getUpcomingEvents, getEventDetails];
