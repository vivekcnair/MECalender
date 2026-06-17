import ChatWidget from "../components/ChatWidget";

const EXAMPLE_QUESTIONS = [
  "What events are happening tomorrow?",
  "Show all IEEE events this month",
  "Where is the AI workshop?",
  "Which cultural events are coming next week?",
];

export default function Chatbot() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">AI Assistant</h1>
        <p className="text-gray-500 mt-1">Ask anything about MEC events, venues, and schedules</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ChatWidget />
        </div>

        <div>
          <h2 className="font-semibold text-gray-700 mb-3 text-sm">Try asking:</h2>
          <div className="space-y-2">
            {EXAMPLE_QUESTIONS.map((q, i) => (
              <div key={i} className="bg-gray-50 border border-gray-100 rounded-lg px-3 py-2.5 text-sm text-gray-600">
                "{q}"
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
