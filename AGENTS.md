# FieldFold engineering constraints

FieldFold: “Give broken things a second life.” Private by default; intelligent offline; more knowledgeable when connected. Web/desktop Chrome repair intelligence for #BuildHybridAI 2026.

- Execute only the explicitly authorized phase. Phase 1 is the current scope; do not start Phase 2 without permission. Read docs/PROJECT_STATUS.md to resume.
- Work only in this project. Use npm and maintain package-lock.json. No system/browser installs, model downloads, paid resources, deployment, or browser configuration changes without authorization.
- Keep architecture small: Next.js App Router, strict TypeScript, Tailwind, Firebase AI Logic, Zod, Dexie. No extra backend, duplicate AI SDK, authentication system, or speculative infrastructure.
- All inference goes through src/lib/ai. Verify installed Firebase types and official docs. ONLY_ON_DEVICE for private text/images; no silent cloud fallback. PREFER_ON_DEVICE only for explicitly approved cloud-safe requests. ONLY_IN_CLOUD for approved synthesis.
- Cloud data uses strict field allowlists, runtime validation, exact payload review, and explicit per-request approval. Never route private free text through a redaction-only boundary. No raw prompts, photographs, provider messages, or identifying values in logs/telemetry.
- Use SDK-reported inferenceSource or unknown, and measured duration. Never fabricate inference, data, citations, community activity, or metrics. Test doubles are not provider validation.
- Missing configuration, unsupported browsers, model failures, and offline state must fail gracefully. App Check stays enforced. Never commit secrets, debug tokens, or .env.local.
- AI output is untrusted: validate JSON, render as text, distinguish reported observations from hypotheses. Limit checks to non-hazardous external observations. No live mains, battery, or high-voltage repair instructions.
- Warm ivory, forest green, graphite, muted sage, amber warnings; a precise workshop notebook, not a chatbot/dashboard template. Accessible keyboard controls, responsive layout, reduced motion. Every control works; hide unimplemented features.
- Keep output concise; avoid repeated repo-wide scans. Run lint, typecheck, targeted tests, and production build. Report runtime validation honestly. Update status and make coherent commits as requested; do not push unless asked.
