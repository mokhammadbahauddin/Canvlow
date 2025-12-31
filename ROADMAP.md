# Prioritized Roadmap (for assistant-driven improvements)

1) High priority - Observability & CI
   - Add CI that installs deps and runs tests (unit + e2e scaffolding)
   - Add basic telemetry and server-side logging placeholders

2) Medium priority - Tests and examples
   - Add unit tests for core canvas logic and at least one e2e Playwright/Playwright-like scenario
   - Add sample datasets and failing-case reports

3) Medium-Low - Developer experience
   - Prompt templates, runbooks, and developer onboarding docs
   - Add dev scripts (lint, format, test:watch)

4) Low - Advanced AI integrations
   - Create embeddings for docs and code, configure an MCP/skills layer for domain-specific prompts
   - Add prompt templates and automated PR generation rules

Notes: implement items incrementally; each pull request should be small and include a test or a documented manual verification step.