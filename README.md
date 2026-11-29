# Little Tower

A small, interactive tower of imagined companies, each using an existing Pollinations community agent. Select a floor, enter a brief, and send it to that floor's agent. Rotate the tower, explore the directory, and draft a floor application locally. The application is deliberately a local draft, not a real tenancy or submitted form. The offices and example responses are illustrative, not claims that businesses have hired staff or completed external work.

[![Made with pollinations.ai](https://raw.githubusercontent.com/pollinations/pollinations/main/packages/ui/src/brand/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

## Run

Serve this folder over HTTPS or localhost (e.g. `python3 -m http.server`). The free examples need no sign-in. Connect with Pollinations Pay for one agent request per click; the consent screen lets you review the budget and expiry. Agents and their underlying model calls spend from the caller's balance. No requests occur without the user pressing the button. Each floor keeps its own brief and result for the current visit. Use starter briefs and the elevator to explore. Save selected results to a twelve-card local project board, mark your own decisions, and download a text copy. Examples remain explicitly labelled. Review output before taking action. Community agents can change or become unavailable; response failures are shown without retry.

`polli-connect` uses the documented OAuth flow and keeps the token in session storage. This site does not save, show, or send that token to any other destination. A floor application and any explicitly saved project cards are stored in local storage on the device only. API keys are never included in project cards. Briefs are sent to Pollinations and its agent providers; do not include private information. No external messages or actions are performed by the application.

## Validate

`node --test test.mjs`. This project has no build step. Model selection uses publicly listed community agents. Live OAuth and paid requests must be checked in an actual browser with user consent; unit tests use no credentials or network.
