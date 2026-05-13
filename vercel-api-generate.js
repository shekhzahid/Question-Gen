export default async function handler(req, res) {
  // Only allow POST
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });

  try {
    const { messages, systemPrompt } = req.body;

    if (!messages || !Array.isArray(messages))
      return res.status(400).json({ error: "Invalid request body" });

    const body = {
      contents: messages.map(m => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }]
      })),
      generationConfig: {
        maxOutputTokens: 1024,
        temperature: 0.7
      }
    };

    // Only add system_instruction if provided
    if (systemPrompt && systemPrompt.trim()) {
      body.system_instruction = { parts: [{ text: systemPrompt }] };
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${process.env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      }
    );

    const data = await response.json();

    if (data.error)
      return res.status(500).json({ error: data.error.message });

    if (!data.candidates || !data.candidates[0])
      return res.status(500).json({ error: "No response from Gemini" });

    const text = data.candidates[0].content.parts[0].text;
    res.status(200).json({ text });

  } catch (err) {
    console.error("Gemini proxy error:", err);
    res.status(500).json({ error: err.message || "Internal server error" });
  }
}
