# Security Policy

## Supported Scope & Versions

NodeSim accepts coordinated vulnerability reports for the live web application, edge API functions, and repository configuration currently deployed from `main`:

- **Production application:** `https://www.nodesimapp.com`
- **Vercel Edge Functions:** `frontend/api/gemini.ts`, `frontend/api/share.ts`
- **Database access controls:** `frontend/firestore.rules`
- **HTTP security configuration:** `frontend/vercel.json`
- **Client simulation & netlist importers:** `frontend/src/`

## Reporting a Vulnerability Privately

**Please do not report security vulnerabilities through public GitHub issues, discussions, or pull requests.**

Report suspected vulnerabilities privately using one of these channels:

1. **GitHub Private Vulnerability Reporting (preferred):**  
   `https://github.com/SiD4422/multisimLive/security/advisories/new`
2. **Direct email:**  
   `siddharth@nodesimapp.com` with subject prefix `[NodeSim Security]`

Please include:
- Target URL, file path, or rule/endpoint involved
- Clear step-by-step reproduction or proof-of-concept
- Potential impact (data exposure, XSS, authorization bypass, quota/billing abuse, etc.)

## Response Timeline

- **Acknowledgement:** Within 72 hours of report receipt
- **Triage & confirmation:** Within 5 business days
- **Remediation & disclosure:** Critical/high issues are prioritized immediately on `main` (which deploys automatically to Vercel) and disclosed responsibly after a fix ships

## Safe Harbor & Testing Rules

We appreciate good-faith security research that follows these boundaries:
- Test only against your own accounts, your own locally hosted clone, or public client routes
- Never attempt brute-force / denial-of-service floods, quota exhaustion against `/api/gemini`, automated storage spam against `/sharedCircuits`, or access to other users' private `/users/{uid}` Firestore documents
- Never socially engineer contributors or maintainers

## Security Architecture Notes

- **Client-side execution:** Schematic capture and `ngspice` WebAssembly simulation run entirely inside a sandboxed browser Web Worker (`spiceWorker.ts`) with a 60-second execution watchdog (`spiceEngine.ts`). Unsaved circuits stay in browser storage (`localStorage`).
- **API secret isolation:** `GEMINI_API_KEY` is stored server-side in Vercel environment variables and is never bundled into frontend JavaScript. Users who enter a personal Gemini API key (BYOK) keep that key locally in browser storage (`keyStorage.ts`), sent directly from their browser to Google's API.
- **Database authorization:** Cloud-published circuits, shared short links, and user saves are protected by least-privilege owner checks, schema allowlists, payload caps, and anti-privilege-escalation rules in `frontend/firestore.rules`.
