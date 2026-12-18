# Fabriek Concept

**An interactive UI prototype for coordinating AI coding agents across software projects.** See which task needs your attention, what’s blocked and which changes are ready for review.

The prototype runs on **fictional data**. You can edit plans, comment on code and change agent assignments in the browser. Workers, model responses, CI results and pull requests are simulated. The prototype never executes agent commands, calls AI models or modifies repositories.

[Mobile before and after](docs/mobile-before-after.html) · [Visual guide](docs/index.html) · [Run locally](#run-locally) · [Built with Lovable](#built-with-lovable)

![Atlas Editor’s factory floor showing jobs moving from specification through parallel reviews to a human decision](docs/factory-floor.webp)

Open [Mobile before and after](docs/mobile-before-after.html) in a browser to compare all ten screens and six panels at 390 × 844. The page works offline and includes the original PNGs. In the app, use a viewport under 900 CSS pixels for bottom tabs, in-app Back and full-screen dialogs.

## Explore the prototype

- **Projects** — Find the next action, see what it unblocks, and snooze it until tomorrow or until something changes.
- **Factory floor** — Open Atlas Editor to follow a job from specification to approval. Try changing the reviewers or pausing the line.
- **Planning** — Comment on a range of Markdown lines, edit a specification and compare revisions.
- **Review IDE** — Compare selected sample commits with `main`, comment on either side of a diff and check outstanding reviews.
- **Agents** — Create an agent profile, edit its instructions and choose a preferred model. Set default assignments in Settings or override them for one project.
- **Run chat** — Open a job and select the chat icon beside Expand. Follow the simulated output, inspect files and checks, or expand the panel to see job details alongside the conversation on desktop.
- **Chat controls** — Choose the model and effort, paste text or images, or drop files into the composer. Files stay in the browser. The context ring opens a [usage breakdown](docs/run-chat-mobile.png) and links back to the job brief.
- **Usage estimates** — Job and Factory chat use fictional counts, a 128,000-token sample window and example USD rates for the selected model. Follow-ups approximate text at four characters per token and reserve 1,250 tokens per file. Switching models reprices the sample conversation. The app has no access to local agent sessions or billing.

| Try this job | What to explore |
| --- | --- |
| FB-1042 | Expand a web search, preview multiple answers, then open Probe’s chat under Agent review. |
| FB-1047 | Inspect saved answers and approve or deny a simulated Claude Code command. |
| FB-1040 | Compare syntax palettes and tap a thumbnail for the full image. |
| FB-1046 | Inspect test failures and the stack trace. |
| FB-1050 | Check queue dependencies and discuss the plan before work starts. |

For a tour without installing anything, download [the visual guide](docs/index.html) and open it in your browser. The single HTML file includes 88 screenshots, short explanations and links to individual views.

## Run locally

Use Node.js 24 and npm 11. From the project directory, run the following commands and open the local address printed by Vite.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

No accounts, API keys or environment files are required. Run `npm test` for the test suite and `npm run build` for a production build.

### What the browser remembers

Most changes reset on reload. The browser can retain theme and sidebar preferences. Review drafts can survive a reload in the same tab. Their locations are hashed and their text is encrypted, but the key lives in the same session storage. Use sample text only.

## Built with Lovable

This project was built with [Lovable](https://lovable.dev/). Lovable generated portions of the source code in this repository.

[Lovable’s Terms of Service](https://lovable.dev/terms/) cover use of the platform and explain ownership of projects and generated code. Third-party rights still apply. See Lovable’s [guide to code ownership and export](https://docs.lovable.dev/tips-tricks/deployment-hosting-ownership).

The build uses [@lovable.dev/vite-tanstack-config 2.28.0](https://www.npmjs.com/package/@lovable.dev/vite-tanstack-config/v/2.28.0). **Its MIT license applies to that package alone.**

## Project and third-party licenses

See [third-party notices](THIRD_PARTY_NOTICES.md) for the licenses and credits for Vercel AI Elements, shadcn/ui and Lucide. No project-wide license has been granted for the original Fabriek code or documentation.
