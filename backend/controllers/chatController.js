const { chat } = require("../ai/langchainAgent");

exports.handleChat = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: "Message is required" });
    const reply = await chat(message);
    res.json({ reply });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
