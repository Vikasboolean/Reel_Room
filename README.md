# ReelRoom

A responsive movie discovery site powered by the YouTube Data API. Videos play through YouTube's official embedded player; the app does not download or re-host content.

## Run locally

1. Create a project in [Google Cloud Console](https://console.cloud.google.com/).
2. Enable **YouTube Data API v3** and create an API key. Restrict the key to that API and your server IP in production.
3. Copy `.env.example` to `.env` and add your key.
4. Install and run:

   ```powershell
   npm install
   npm run dev
   ```

5. Open <http://localhost:3000>.

## Notes

- Search uses only videos marked as embeddable and syndicated by YouTube.
- A search request costs YouTube API quota. Consider caching results before production use.
- Only feature videos that you have the right to promote, and follow the YouTube API Services Terms of Service.
