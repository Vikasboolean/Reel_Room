import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT) || 3000;
const root = path.dirname(fileURLToPath(import.meta.url));

app.disable("x-powered-by");
app.use(express.static(path.join(root, "public")));

app.get("/api/search", async (req, res) => {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: "YouTube API key is not configured. Add YOUTUBE_API_KEY to your .env file."
    });
  }

  const query = String(req.query.q || "full movie official").trim().slice(0, 100);
  const pageToken = String(req.query.pageToken || "").slice(0, 200);
  const params = new URLSearchParams({
    key: apiKey,
    part: "snippet",
    type: "video",
    q: query,
    maxResults: "12",
    videoEmbeddable: "true",
    videoSyndicated: "true",
    safeSearch: "moderate"
  });
  if (pageToken) params.set("pageToken", pageToken);

  try {
    const response = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`);
    const data = await response.json();
    if (!response.ok) {
      const message = data?.error?.message || "YouTube request failed.";
      return res.status(response.status).json({ error: message });
    }

    res.json({
      nextPageToken: data.nextPageToken || null,
      items: (data.items || []).map(({ id, snippet }) => ({
        id: id.videoId,
        title: snippet.title,
        description: snippet.description,
        channel: snippet.channelTitle,
        publishedAt: snippet.publishedAt,
        thumbnail: snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url
      }))
    });
  } catch {
    res.status(502).json({ error: "Could not connect to YouTube. Please try again." });
  }
});

app.use((_req, res) => res.sendFile(path.join(root, "public", "index.html")));

app.listen(port, () => {
  console.log(`ReelRoom is running at http://localhost:${port}`);
});
