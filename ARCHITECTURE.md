# Architecture Overview

This project is a Next.js (16.x) + React (19.x) application with TypeScript support. Key libraries: Zustand for state, TailwindCSS, Radix UI, and various canvas/drawing helpers (perfect-freehand, react-window, html-to-image).

Directory layout (important folders):
- pages / app (Next.js app): UI routes and server components
- components: UI components
- lib: shared utilities
- public: static assets
- styles: tailwind config and styles

Guidance to improve the assistant’s effectiveness:
- Add a concise architecture diagram (draw.io or mermaid) and a component-map that explains data flow and responsibilities.
- Provide a README per major subsystem (canvas, networking, auth, storage) describing lifecycle and common failure modes.
- Add CI + tests and sample logs/telemetry so the assistant can iterate with concrete feedback.
- Add a CONTRIBUTING.md with coding standards, branch naming, PR template and labels to make automated suggestions actionable.