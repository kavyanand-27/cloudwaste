# CloudWaste frontend

Follow the [root installation guide](../README.md#installation-and-configuration) first. Use Node 24 and run npm ci followed by npm run dev in this directory. Keep the sibling shared directory for UTC metric validation. The development server uses http://localhost:5173. See [project setup](../README.md) for backend configuration.

Copy [.env.example](.env.example) to `.env` and set `VITE_API_URL` before building if the API differs from http://localhost:5000/api. Frontend environment variables are public. Keep secrets in backend configuration only.

Run npm run lint for Oxlint and npm run build for a production bundle. Preview the build locally with `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`. Include `http://127.0.0.1:4173` in backend `CORS_ORIGIN` and restart the API before testing. Serve `dist` with a fallback to index.html for client-side routes. Preserve generated asset paths for lazy page imports. See [test results](../docs/TESTING.md) and [session limitations](../docs/ARCHITECTURE.md).
