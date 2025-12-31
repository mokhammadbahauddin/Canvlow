# Infinite Canvas App — PRD v2 (Brutally Honest Review + Actionable Plan)

> Summary (brutally honest): The app has a promising concept and reasonable stack (Next.js + React + TypeScript), but the repo shows unfinalized CI, missing automated measurements, and a high risk of poor runtime performance under real-world load. Dependencies include many heavy packages (framer-motion, react-pdf, html2canvas, jspdf, etc.) that will bloat client bundles if not code-split. Current setup lacks instrumentation, structured e2e/MCP integration, performance budgets, and a reproducible CI that runs Lighthouse/bundle checks on PRs — fix those first.

---

## 1. Goals (refined)
- Deliver a responsive, 60fps infinite-canvas experience on mid-range devices with complex drawings.
- Provide robust real-time collaboration with sub-100ms update propagation for active sessions.
- Automate quality gates in CI: build, lint, typecheck, bundle-size, Lighthouse, MCP tests, and publish artifacts.
- Provide telemetry & error monitoring (Web Vitals, Sentry) and a deterministic release path (feature flags + canary).

## 2. One-line problem statement
The product risks shipping slow initial loads and large client bundles while lacking automated measurement and regression protection; this threatens adoption for performance-sensitive users (designers, product teams).

## 3. Brutal technical review (key findings & severity)
- Heavy dependency surface (high severity): Numerous large libs increase bundle size — many may be dev-only or used in isolated features.
- No active CI workflows in repository root (.github/workflows is not created) (medium severity): templates exist but not installed; PRs won't be gated.
- No instrumentation or monitoring (high severity): no Sentry, web-vitals, or analytics configured to detect regressions in the wild.
- No automated bundle analysis and Lighthouse checks (high severity): regressions will go unnoticed.
- Real-time architecture unspecified (critical): no notes about CRDT/OT, server architecture, or scaling strategy for collaboration.
- Testing strategy missing (high severity): PRD references TestSprite MCP but there is no config or integration; acceptance criteria unclear.
- Next config disables image optimization (images.unoptimized = true) — ok for local dev but will hurt production performance if unchanged (medium severity).

## 4. Recommended architecture & technical choices
- Real-time sync: adopt CRDT (e.g., Yjs) or OT depending on conflict resolution needs; pick CRDT if offline-first sync and merging are priorities. Use a dedicated real-time backend (WebSocket or WebRTC mesh) with a scalable message broker (Redis streams / ephemeral pubsub) and an authoritative store for persistence (Postgres + JSONB or CouchDB-like if you prefer a document DB).
- Rendering & performance:
  - Keep the render loop on a separate layer (requestAnimationFrame) and avoid heavy React re-renders in the canvas hot path; use offscreen canvas or WebGL for complex strokes.
  - Heavy computations (smoothing, hit-testing) should be in a Web Worker (or WASM if extremely CPU-bound).
  - Use virtualization for panels and lists (react-window is present — good).
- Bundling & code split:
  - Dynamic import for large components (react-pdf, pptx-preview, office-viewer, large editors). Generate per-feature chunks.
  - Remove or lazy-load framer-motion where not essential; replace with lighter motion utilities if only small animations needed.
- Images & assets:
  - Re-enable Next.js image optimization in production and serve images via CDN.
- Server-side rendering:
  - Use SSR or incremental static props for marketing pages; for the app shell, use an optimized client entry with persistent cache and service worker for offline.

## 5. CI / GitHub Workflow design (must-haves)
Create these workflows in .github/workflows (templates exist in repo; move them into place):
1. CI (on push & PR): checkout, pnpm install (cache pnpm store), lint, typecheck (tsc --noEmit), build (ANALYZE optional), run unit tests, upload .next as artifact.
2. Bundle check (on PR): run ANALYZE=true pnpm build, produce bundle report artifacts and fail PR if bundle > budget (set budgets using file sizes or use webpack-bundle-analyzer output). Provide human-readable diff in PR comments.
3. Lighthouse (on PR + schedule): use a headless job to start the app (build && start) and run Lighthouse against key routes (home, editor, project page). Fail on regressions vs baseline.
4. MCP (TestSprite) integration: automated nightly or PR-triggered run of MCP full-suite tests (functional, boundary, UI). Publish reports & attach artifacts; fail release if critical tests fail.
5. Canary/Release: on merge to main, run staged rollout (deploy to canary environment), smoke tests, then promote.

## 6. Testing & MCP strategy (concrete)
- Unit tests: use Jest/ Vitest for isolated logic (math, transforms, serialization).
- Integration tests: React Testing Library for component interactions.
- MCP/TestSprite: implement deterministic scenarios for:
  - Editor basic flows (draw, pan, zoom, rotate, layer create/delete)
  - Large-canvas stress tests (1000 shapes: latency and memory assertions)
  - Collaboration tests: multi-client concurrency scenarios, causality checks, and merge correctness
  - Export/import tests (PNG/PDF/SVG) validation
- Test targets & SLOs: 90%+ MCP test pass for PR gating; 60fps sustained in CPU-limited simulated device during MCP stress runs.

## 7. Observability & monitoring
- Client: integrate web-vitals reporting and send core metrics to analytics; instrument long tasks (over 50ms) and lost frames.
- Errors: integrate Sentry for client/server uncaught exceptions, attach user & session context, breadcrumbs for canvas events.
- Real-time metrics: track messages/sec, queue lengths, client latency percentiles (p50/p95/p99), and sync failure rates.
- Dashboards & alerts: create SLOs and alert on Web Vitals regression, MCP failures, rising error rates, or increased bundle size.

## 8. Performance budgets (suggested)
- First meaningful paint (app shell): < 1.2s on 3G CPU throttled test
- Time to interactive: < 2.5s
- Total JS bundle initial payload: < 300 KB gzipped (aim 200 KB)
- Editor hot path: maintain 60fps at p95 with typical document (100 objects) and degrade gracefully with fallback rendering if load increases.

## 9. Security & privacy
- Sanitize/imported files (pptx, office) server-side to avoid embedded malicious content.
- Enforce CSP headers, cookie flags (HttpOnly, Secure), and proper CORS policies.
- Ensure exported documents do not leak server-only secrets or session tokens.

## 10. Developer workflows & PR checklist (enforce in PR template)
- Include CHANGELOG entry and a one-line summary of performance impact.
- Run pnpm lint, pnpm build, and local Lighthouse basic check before PR.
- Attach MCP test run summary (or link to recent passing run).
- Ensure large dependency additions are approved and justified.

## 11. Roadmap & milestones (90-day plan)
1. Week 1–2: Install CI workflows (move templates), enable bundle-analyzer, add Sentry & web-vitals, add pnpm caching.
2. Week 3–4: Implement bundle-splitting for heavy libs, enable dynamic imports, and re-enable Next.js image optimization in production build.
3. Week 5–8: Integrate MCP/TestSprite for critical flows and add MCP job to CI (nightly + PR smoke).
4. Week 9–12: Implement real-time backend prototype (Yjs or chosen CRDT) and run stress tests; set up monitoring dashboards.

## 12. Backlog (concrete tickets to create now)
- T1: Move workflow templates into .github/workflows and enforce CI gating on PRs. (high)
- T2: Add @next/bundle-analyzer, update next.config (done), add npm analyze script (done), and add check to PRs that compares bundle report to baseline. (high)
- T3: Integrate Sentry and web-vitals with a lightweight consent/opt-out flow. (high)
- T4: Add TestSprite MCP baseline tests for editor basics (draw, pan, zoom, export). (critical)
- T5: Identify top 10 largest client bundles and plan chunking/lazy-load. (high)
- T6: Move heavy features (react-pdf, pptx-preview) to dynamic imports and provide loading skeletons. (high)
- T7: Re-enable Next image optimization for production builds and add CDN config. (medium)

## 13. Acceptance criteria for release
- CI runs on PRs and blocks merges for build/lint/typecheck failures.
- Bundle size and Lighthouse audits run on PRs and alert on regressions > 10%.
- MCP runs for core flows are green for nightly and smoke for PRs.
- Sentry and web-vitals reporting visible in dashboards with alerts configured.
- Real-time sync prototype passes p95 latency under simulated load and merges conflict-free.

## 14. Team roles & responsibilities (suggested)
- Engineering lead: owns the real-time architecture decision and release gating.
- Performance engineer (or senior frontend): owns bundle budgets, dynamic imports, and RAF path refactors.
- QA/MCP owner: writes and maintains TestSprite test suites and interprets failures.
- DevOps: sets up GitHub Actions, artifacts, and canary deployment pipelines.

## 15. Final blunt advice
Start by shipping observability and CI gates — they buy time and make future optimizations safe. Prioritize decoupling heavy dependencies from the initial app shell and architect the real-time layer with a clear conflict-resolution strategy (CRDT vs OT) before investing heavily in sync features.

---

If this looks good, next steps can be automated: (A) move the workflow templates into .github\workflows (run provided move_workflows.bat), (B) commit Sentry/web-vitals integration snippet and add secrets, (C) create TestSprite MCP baseline tests and wire them into CI. Request which of A/B/C to implement now and a small PR will be created with the changes.