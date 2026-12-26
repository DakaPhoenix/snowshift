# Snowshift

[![45 minutes to print. One AI runs out of quota. Can the crew save the zine?](docs/cover.png)](https://dakaphoenix.github.io/snowshift/)

The printer starts in 45 minutes. Comet, the AI handling both the photos and the layout, runs out of quota. Most of the team can help. Only Ember can check the private releases.

Snowshift finds available substitutes and gives each one a place to resume. It leaves private steps with their original owners.

## Try it in a minute

Open the [interactive demo](https://dakaphoenix.github.io/snowshift/) or [download Snowshift.html](https://github.com/DakaPhoenix/snowshift/raw/refs/heads/main/Snowshift.html) and open it in a current browser. It works offline without an account, external fonts, cookies or telemetry.

1. Select **Take Comet offline**. Nova picks the photos and Orbit takes over the layout.
2. Compare **Original owners** with **With Snowshift** in the print schedule. With the same outage, one step finishes on time with the original owners. Snowshift schedules all five in 38 minutes.
3. Select **Review 2 handoffs** to see both checkpoints, then **Read First Snow**. Turn the pages with the arrows or swipe on a phone. **Print zine** lays out all eight illustrations for printing or saving as a PDF.
4. Switch off Ember. The release check stays private and the export waits. Or open **Sprite run** and select **Simulate failure** to see what happens when the backups lose the photo workspace.

The zine is an original illustrated sample. The agent plans the work and prepares handoffs. It doesn't generate the artwork, send tasks to a model or start a print job.

## What ran on Fly

On December 26, 2026, a private Fly.io Sprite used a Custom API connector and returned this result. We verified the cold stop after the run. The finish time is the simulated project schedule. This summary omits the handoff payloads.

```json
{"ok":true,"source":"sprite","available":3,"planned":5,"moved":2,"blocked":0,"finish":38}
```

The local demo replays this scenario. A healthy service lets the backups work. An unavailable service leaves just the owner-only review. The demo never calls Fly or an external API.

## Try your own project

Use **How it works** to save an example project. Change the sample JSON in a text editor, then choose **Open your own project**. Keep sensitive material out of project files. The private flag restricts assignment and handoff exports. It does not encrypt files or authenticate users.

## How the agent decides

The planner searches task orders and eligible owners. It respects dependencies, skills, remaining minutes, simultaneous work on different agents and exclusive ownership of private tasks. It prioritizes the number of tasks completed by the deadline, then total completion, fewer owner changes, shorter finish time and lower total completion times. Results are deterministic. There are no model calls or background loops.

Recovered minutes count newly on-time tasks compared with the best original-owner-only schedule under the same outage. They measure gross work recovered across people or agents. Elapsed time appears separately. The scope is one small work session, up to six agents, six tasks and 32 KB of input. A saved handoff file contains only moved tasks. Nothing is dispatched automatically.

## Run locally

Requires Node.js 22 or newer, with no dependencies.

```sh
node build.mjs
node --test test/*.test.mjs
node agent.mjs --demo
node agent.mjs --plan example.json
```

The browser bundle and the command line share the same planning code. The example uses invented names, work and checkpoints. The optional Windows operations tests use PowerShell 7.2 or newer and a mocked Fly CLI.

## Sprite mode

The three runtime files are `agent.mjs`, `engine.mjs` and `feed.mjs`. The demo models a limited photo workspace. The backups rely on it. A dedicated Custom API connector named `hackmas-synthetic` points at the synthetic health endpoint on https://httpbin.org. It must be scoped to the test Sprite. No private workspace data is sent. The sole upstream request is a GET to `/status/200` through the Sprites 2 gateway.

On a private Sprite with this connector already granted and the three files present, the entry point is `node agent.mjs --sprite hackmas-synthetic`. As documented by [Fly](https://docs.fly.io/sprites/sprites-2/connectors), the agent discovers the gateway with `sprite-env connectors find`. It accepts only the internal gateway. It follows no redirects, passes no credentials, and discards the response body. A healthy result enables the backup agents and produces two concrete handoff packets. A failed check returns a nonzero exit and a restricted plan with no transfers. It cannot report a successful live run from a local fixture.

The HTTP service is a synthetic availability signal. It does not deliver assets or run a model. The offline page simulates a healthy workspace and never connects to Fly. It contains no private bridge, agent identity, local account or live network configuration.

The optional private runner in `ops` defaults to preview. It checks for an existing starter credit, no card or parent billing, a narrowly scoped connector and an unused name. Its one-cent target is checked after creation and before execution. [Fly checks usage periodically](https://docs.fly.io/sprites/sprites-2/spend-limits), so a configured limit is not an exact cutoff. It attempts a cold stop after execution. It never deletes a Sprite or updates a connector.
