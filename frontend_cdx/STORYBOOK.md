# Storybook: DataTable review and runbook

## Scope

Storybook 10.6.11 is configured for the existing React 18 + Vite 5 frontend. The stories use the CSF factory API (`preview.meta()` and `meta.story()`) and the application stylesheet. They do not require the FastAPI backend.

- **TwentyItems**: exactly 20 synthetic student records, all visible initially. Choose 10 records per page and use the navigation arrows to exercise controlled pagination.
- **Empty**: zero records; the existing `No records` cell and `0-0 of 0` footer.
- **NetworkError**: a mocked transport failure. A story-only parent calls `fetch('/users?limit=10&offset=0')`. MSW intercepts the request and returns `HttpResponse.error()`, so the promise rejects rather than returning a normal HTTP error response. The catch path displays the application's existing error message, `Unable to reach backend API.`, above the empty table. The play function asserts that the MSW handler ran and that the error and empty table are visible.

DataTable does not itself fetch records or accept an error prop. The wrapper therefore models the parent without changing production DataTable or App behavior. The network story tests the simulated parent and table presentation, not the original App's complete dashboard-fetch workflow.

## Install and run

Use Node.js 22.12+ or a compatible newer version. From the repository root:

```bash
cd frontend_cdx
npm ci
npm run storybook
```

Open the URL printed by Storybook (normally http://localhost:6006), then select **Components > DataTable**. Choose **Twenty Items**, **Empty**, or **Network Error**.

MSW is initialized in `.storybook/preview.ts` with the loader applied before rendering. The generated worker resides in `.storybook/public/mockServiceWorker.js`, served only by Storybook via `staticDirs`. It is checked in, so no worker-generation step is required to run the stories. When upgrading MSW, regenerate it with:

```bash
npx msw init .storybook/public --no-save
```

## Build and verify

```bash
npm run build
npm run build-storybook
```

1. **Twenty Items**: 20 rows initially, then 10 per page when selected; navigation reaches rows 11–20.
2. **Empty**: the empty row and footer appear.
3. **Network Error**: the error alert appears after the intercepted rejection; the Storybook play function checks the handler invocation and rendered output. In browser developer tools the mocked /users request fails instead of reaching the backend.

## Implementation log

- Inspected the source at GitHub main revision 5398b38d664fe8c206d20a5411a59378c5dbea02.
- Added independent deterministic story fixtures and existing application styles.
- Replaced the static error message with MSW's asynchronous network error mock.
- Installed exact Storybook and MSW versions and regenerated package-lock.json. The Storybook CLI generated its own storybook.lock.
- Switched TypeScript moduleResolution from Node to Bundler (Vite-compatible resolution of Storybook ESM exports).
- Verified: application TypeScript/Vite build passed; Storybook static build passed using a temporary sandbox-only network-interface fallback; generated Storybook index contains all three stories.
- Verified separately: MSW's Node interceptor caught a /users request and caused fetch to reject with TypeError.
- Browser verification remains pending: Chromium executable is unavailable in the sandbox. The play function is included but was not executed against a real browser here.

No production components or backend files have been edited. No Git commit, branch update, or push has been made. Review and approval are required before publication.
