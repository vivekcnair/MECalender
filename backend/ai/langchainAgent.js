const { ChatGroq } = require("@langchain/groq");
const { createReactAgent } = require("@langchain/langgraph/prebuilt");
const tools = require("./tools");

let agentExecutor = null;

const initAgent = async () => {
  if (agentExecutor) return agentExecutor;

  const llm = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: "llama-3.3-70b-versatile",
    temperature: 0,
  });

  agentExecutor = await createReactAgent({ llm, tools });

  return agentExecutor;
};

const chat = async (userMessage) => {
  try {
    const agent = await initAgent();
    const result = await agent.invoke({
  messages: [
    {
      role: "user",
      content: `You are MECalendar's helpful assistant for Model Engineering College. Today's date is ${new Date().toDateString()}. Answer questions about college events, venues, and schedules. Be concise and friendly. dont answer any external questions which is not related to the college events, venues, and schedules.

User question: ${userMessage}`
    }
  ]
});

const lastMessage =
  result.messages[result.messages.length - 1];

return lastMessage.content;
  } catch (err) {
    console.error("Agent error:", err);
    throw new Error("Failed to process chat request");
  }
};

module.exports = { chat };
