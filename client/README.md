# Codewise

Codewise is a MERN coding-practice platform with method-only challenge templates, multi-language test execution through a self-hosted Judge0 service, AI code review, saved learning history, and a separate learner profile.

## Run locally

1. Start Docker Desktop with Linux containers enabled.
2. In `judge0/`, copy `.env.example` to `.env` and replace all three values with unique, long random secrets. Keep this file private.
3. From `judge0/`, start the isolated runner:
   ```powershell
   docker compose --env-file .env up -d --build
   ```
4. Configure `server/.env` with `MONGO_URI`, a stable `JWT_SECRET`, and `GEMINI_API_KEY`. Put `JUDGE0_TOKEN` in the ignored `server/.env.local` file; it must match `JUDGE0_AUTHN_TOKEN` in `judge0/.env`. Keep the same `JWT_SECRET` across server restarts and instances; changing it invalidates existing login sessions. `PORT` is optional and defaults to `5000`.
5. In `server/`, run `npm install` once and then `npm start`.
6. In `client/`, run `npm install` once and then `npm run dev`.
7. Open the Vite URL and register or sign in.

The Judge0 port is bound to localhost. Do not expose it directly to the public internet. The Judge0 server and worker need privileged Docker access to execute untrusted submissions; use this setup only on a trusted host with Docker Desktop running. Resource and execution limits are set in `judge0/docker-compose.yml`.

The client uses `http://localhost:5000/api` by default. Set `VITE_API_URL` to override that API base URL.

If **Run tests** reports a missing Judge0 token, confirm `server/.env.local` contains `JUDGE0_TOKEN` matching `JUDGE0_AUTHN_TOKEN` in `judge0/.env`. If Judge0 is unreachable, start Docker Desktop and run `docker compose --env-file .env up -d --build` from `judge0/`. Restart the backend after changing environment files.

## Practice flow

- Choose a challenge and programming language. The editor provides the required method signature and keeps separate in-session drafts for each challenge and language.
- **Run tests** sends the method and challenge tests to the authenticated Judge0 instance. Passing results and challenge progress are saved to the signed-in account.
- **Analyze solution** sends the selected code to Google Gemini, then stores the exact code, review, score, and matching test results in MongoDB history.
- Suggested fixes are normalized to the method-only editor format. The Java runner also accepts a `Solution` class wrapper for compatibility with existing drafts.
- Suggested fixes can be applied once per matching review. Edit the code and request a new analysis to get another suggestion.
- Open **Profile** to edit your display name and review challenge progress, scores, practiced languages, recent reviews, and your yearly practice activity heatmap.
- Upload or remove a PNG, JPEG, or WebP profile photo (up to 2 MB) from the profile page.

## Judge0 configuration

The runner is pinned to Judge0 CE `1.13.1`. It uses language IDs for JavaScript, TypeScript, Python 3, Java, C++, C#, Go, Rust, PHP, and Ruby. If you change the Judge0 image or its language catalog, verify the IDs in `/languages` and update `server/services/judge0Runner.js` accordingly.

The local Judge0 image passes fixed JVM options through the sandbox so Java can start within its memory limit. Java submissions are limited to 1 GB and compilation to 15 seconds; other languages retain their 128 MB limit.

AI code analysis uses `gemini-3.5-flash-lite` first, with `gemini-3.8-flash` as a fallback. Both model requests use the Gemini API `generateContent` endpoint.

When Docker Desktop cannot start JavaScript submissions through Judge0 `isolate`, the JavaScript and TypeScript runner uses a hardened disposable Docker container as a fallback. The fallback disables networking, filesystem writes, privileges, and extra capabilities, and enforces memory, CPU, process, and wall-time limits.

Stop the service with `docker compose --env-file .env down`. To preserve progress data, do not remove the `judge0-data` volume.
