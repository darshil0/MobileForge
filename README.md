# MobileForge

MobileForge is a web-based studio for designing Java mobile test automation frameworks. Configure a framework and device matrix, inspect generated files and guardrail audits, simulate TestNG runs, and download the generated project as a ZIP.

The generated project is separate from this web app: the root package scripts below run the MobileForge studio, while the Architect and Documentation workspaces generate a Maven or Gradle Java framework.

## Requirements

- Node.js 22.18+ and npm
- A Gemini API key to use the AI generation, locator analysis, and failure diagnosis features

The studio and its framework generator work without a Gemini key; only the AI endpoints require one.

## Run locally

```bash
npm ci
cp .env.example .env
```

Set `GEMINI_API_KEY` in `.env` to enable AI features. The example file contains a placeholder, not a working key. Then start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The `/api/health` endpoint reports whether the AI key is configured.

For production, build the client and start the Express server in production mode:

```bash
npm run build
NODE_ENV=production npm start
```

## Workspaces

- **Architect**: Select build tool, Java version, automation and reporting strategies; edit framework options; review generated files and audit results.
- **Device Matrix**: Add and enable Android/iOS targets, configure parallel execution, and preview the generated `testng.xml`.
- **AI Generator**: Generate Page Objects and TestNG tests, analyze locators, and diagnose test failures. Requires `GEMINI_API_KEY`.
- **Test Runner**: Explore a simulated TestNG run and export its Extent-style HTML report.
- **Documentation**: Browse the generated framework's README, architecture, reporting, and CI/CD guides.

Use the **Download ZIP** action to export the configured Java framework. Configure real device identifiers, app artifacts, and endpoints in the generated project before running tests against devices.

## Development checks

```bash
npm test       # framework generator and behavior tests
npm run lint   # TypeScript typecheck
npm run build  # production client build
```

## Configuration and security

The UI saves the current framework configuration in browser local storage. Use **Reset** in the Architect workspace to restore defaults. The backend reads `GEMINI_API_KEY` from the process environment or `.env`; keep real keys out of source control and never use the placeholder from `.env.example` as a credential.
