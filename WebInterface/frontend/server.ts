import express from "express";
import path from "path";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// The model API connection logic has been migrated to the frontend (WorkspaceView.tsx)
// to bypass Vercel serverless limitations on Vite projects without an api/ directory.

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
