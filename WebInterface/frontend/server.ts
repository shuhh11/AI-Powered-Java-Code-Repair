import express from "express";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Custom Model API config from environment variables
const MODEL_API_URL = process.env.MODEL_API_URL || "http://localhost:11434/v1";
const MODEL_API_KEY = process.env.MODEL_API_KEY || "";
const DEFAULT_MODEL = process.env.DEFAULT_MODEL || "ft-bugpatch-llama3-8b";

// Helper function to robustly parse JSON output from models
function parseJSONContent(text: string) {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch (e) {
    // Try to extract JSON from markdown code block if model wrapped it
    const jsonMatch = trimmed.match(/```json\s*([\s\S]*?)\s*```/) || trimmed.match(/```\s*([\s\S]*?)\s*```/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[1].trim());
      } catch (innerError) {
        // Fall through
      }
    }
    throw e;
  }
}

// REST API endpoint to analyze and correct code bugs
app.post("/api/fix-bug", async (req, res) => {
  const { code, language, model = DEFAULT_MODEL } = req.body;

  if (!code) {
    res.status(400).json({ error: "Code parameter is required." });
    return;
  }

  try {
    const systemPrompt = `You are BugPatch, an expert developer and automated bug correction engine.
Your goal is to parse the user's provided code (written in ${language || 'Java'}), find any syntax or logical bugs, and output the correct version along with a highly precise diff.

You must reply with a JSON object conforming exactly to this schema:
- explanation: A concise, technical explanation of the identified bug and the fix (1-3 sentences).
- fixedCode: The complete, revised content of the code file.
- diffLines: An array of all lines from the reconstructed diff, tracking original unchanged lines, removed lines, and added lines in sequence.
  Each line in diffLines must have:
    - type: 'normal' (for unchanged context lines), 'removed' (for lines in original that are replaced, with no '+' prefix, maybe '-' prefix), 'added' (for replacement lines, with a '+' prefix).
    - text: The actual line content (including spacing/indentation, optional + or - prefix). Make sure all code lines are accounted for from beginning to end so the user can see the full file.
`;

    const userPrompt = `Language: ${language || 'Java'}
Code:
\`\`\`${language || 'java'}
${code}
\`\`\`
Please analyze this code and provide the bugfix details according to your schema instructions.`;

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "ngrok-skip-browser-warning": "true",
    };
    if (MODEL_API_KEY) {
      headers["Authorization"] = `Bearer ${MODEL_API_KEY}`;
    }

    const payload = {
      model: model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      response_format: { type: "json_object" }
    };

    const response = await fetch(`${MODEL_API_URL}/chat/completions`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Model API error (${response.status}): ${errorText}`);
    }

    const responseData: any = await response.json();
    const responseText = responseData.choices?.[0]?.message?.content;
    if (!responseText) {
      throw new Error("No response content generated from the model.");
    }

    const payloadObj = parseJSONContent(responseText);
    res.json(payloadObj);
  } catch (err: any) {
    console.error("Model API error:", err);
    res.status(500).json({
      error: err.message || "An error occurred during AI analysis."
    });
  }
});

// Configure static assets serving & Vite middleware
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`BugPatch Server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  setupVite();
}

export default app;
