# Casos da Lupa

[Versão em português](README.md)

A cooperative deduction game for the browser, for 2 to 6 players (people or bots), 20 to 30 minutes, for all ages (8+). In the first case, the party cake has vanished: the team investigates places, questions suspects and accuses who took the cake and where it is hidden, before 6 PM. Every clue is true. Each suspect and each place has a card with traits (hat, glasses, grass, roof…): the clues talk about those traits, and the team matches them with the cards and crosses out in the notebook who it cannot be. When questioning, the team picks the question ("Did you see anyone?" or "Where were you today?"), and some clues only rule things out when linked to another one. Some places keep the clue on a torn note or in a box with a symbol lock: the team puts it together or opens it to read, or skips it and spends time. Clues that point to the culprit or the hiding place become evidence in the evidence case, and the team can use them to prove the case. At the end, the reveal tells the story of the case. Every day there is a daily challenge: the same case for everyone, at each level.

## Cases

In the lobby, the team picks the case. The rules, levels and clock are the same in both; the suspects, places, traits, clues and story change. The device remembers the last case picked.

- **The party cake is gone!** A neighborhood party, with a bakery, a school and a fair.
- **The camp lantern is gone!** A camp with a lake, trails and a campfire. The team starts at the Clearing and must find the lantern before the 6 PM star hike.

It runs on phones, tablets, desktops and Smart TVs with a browser, as a PWA. When a new version is out, the home screen shows an "Update now" button.

## Modes

- **One device:** everyone gathers around a tablet or notebook.
- **Table:** a large screen shows the notebook and phones act as controllers. Large screens only (tablet, notebook, TV).
- **Online:** a room with a code, each person on their own device.

**Daily challenge:** the button on the home screen (and in the lobby, the online room and the table) sets up the mystery for the date, the same for everyone at each level and in each case. No account, ranking or streak: the device only remembers that you played and the time you won.

First time? The **How to play** button (next to Sound) opens a guided practice game, step by step.

## Levels

Apprentice, Investigator, Expert and Legend. The map, the clock and the clues change with the level:

- **Apprentice:** the clue names the trait and the notebook crosses out by itself.
- **Investigator:** the clue shows only the finding; the team crosses out, and the game warns if something still possible is crossed out.
- **Expert and Legend:** subtler clues, the team crosses out with no checking, and there is a limit of wrong accusations (2 and 1).

## Accessibility

- Large touch targets (at least 44 px), minimum contrast of 4.5:1 and the whole game playable with the keyboard.
- The state of each suspect and place does not rely on color alone: crossed out with a "ruled out" or "one of 2" tag.
- Clues and the clock are announced to screen readers. Short sentences, for 8-year-olds.
- Short sounds with a "Sound" button on every screen; no sound carries information that is not on the screen.
- Short animations, turned off when the device asks for reduced motion.

Details and measurements in [`docs/quality-checklist.md`](docs/quality-checklist.md) (in Portuguese).

## Status

Version 1.4 (Stage 12): a new case, "The camp lantern is gone!", with 10 suspects, 10 places, and its own traits, clues, story and lock symbols. The team picks the case in the lobby, when creating an online room and in the online lobby (only the room's leader can change it); on the table, the leading phone picks and the big screen shows the title. Each case has its own daily challenge. "How to play" still uses the cake, because the rules are the same. It builds on version 1.3 (Stage 11): evidence case, daily challenge and the reveal told as a story. Clues that point to the culprit or the hiding place become evidence in the "Evidence case" tab, next to the notebook; when accusing, the team can pick one piece of evidence for the suspect and one for the place to earn the "Case proven!" seal (proving never changes who wins or the time). The reveal tells the case in short sentences, one at a time, with "Show all". "How to play" shows the evidence case. It builds on version 1.2 (Stage 10): puzzles. Some places keep the clue on a torn note (put the pieces together by their edges) or in a box with a symbol lock (complete the sequences). The map shows where there is a puzzle; a wrong try costs no time, and "Skip puzzle" costs 30 minutes. Whoever found it solves it; online, the others suggest an answer, and on the table the TV shows the puzzle. "How to play" teaches how to put a note together. It builds on version 1.1 (Stage 9): when questioning, the team picks the question ("Did you see anyone?" or "Where were you today?"), and from Investigator on some clues only rule things out when linked to another one. And on version 1.0, with the new mystery dynamic (Stage 7): trait cards, clues that talk about those traits, leads, a notebook the team fills in (shared online and on the table), a limit of wrong accusations in Expert and Legend, and a new "How to play". All three modes work (one device, online and table, with the big screen showing the game and phones as controllers, joining by code or QR code), and the game can be installed and played offline in one-device mode. The game is published and Stage 8 (real games) is done. Next versions in `docs/ROADMAP.md` (in Portuguese).

## How to run

Requirements: Node 24 (see `.nvmrc`) and pnpm 12.

```bash
pnpm install
pnpm test        # unit and property tests (Vitest + fast-check)
pnpm lint        # ESLint (with the architecture rules) and Prettier
pnpm typecheck   # strict TypeScript in every package
pnpm build       # website (Vite) and Worker (wrangler, without publishing)
pnpm e2e         # end-to-end tests (Playwright + axe-core)
pnpm simulate    # bot simulation: 10,000 mysteries per level and bot (not part of pnpm test)
pnpm simulate --theme camp-lantern  # the same simulation for the camp case (v1.4)
pnpm simulate:check  # reduced CI simulation, for both cases: fails if a level misses its target or a daily challenge fails
pnpm --filter @magnifier-cases/web dev      # website in development mode
pnpm dev:online # builds the website and starts the local Cloudflare server: open http://localhost:8787 (online and one device)
pnpm --filter @magnifier-cases/web perf     # performance measurements (6× CPU and 3G; build first)
pnpm cf:deploy   # publishes to Cloudflare by hand (see docs/deploy.md)
```

## Structure

| Folder              | Contents                                                                  |
| ------------------- | ------------------------------------------------------------------------- |
| `packages/engine`   | Rules engine, generator and solver (pure, no I/O)                         |
| `packages/content`  | Theme, clue templates, PT-BR and EN texts and the public name (`appName`) |
| `packages/protocol` | Messages between the device and the server                                |
| `packages/kit`      | Rooms, seats, reconnection, limits and table mode (game-agnostic)         |
| `packages/bots`     | Ideal, casual and random bots (public view only)                          |
| `packages/sim`      | Batch simulation                                                          |
| `apps/web`          | User interface (Svelte 5 + Vite)                                          |
| `apps/server`       | Cloudflare Worker + one Durable Object per room                           |

Dependencies point inwards: the interface and the server depend on the engine, and the engine depends on nothing. ESLint enforces this.

## Documentation

- [Rules](docs/magnifier-cases-rules.md) (Portuguese)
- [Technical specification](docs/magnifier-cases-tech-spec.md) (Portuguese)
- [Roadmap](docs/ROADMAP.md) (Portuguese)
- [Accessibility and performance checklist](docs/quality-checklist.md) (Portuguese)
- [Real-device test](docs/device-test.md) (Portuguese)
- [Simulation reports](docs/simulation/README.md) (Portuguese)
- [Publishing on Cloudflare](docs/deploy.md) (Portuguese)
- [Playtests with people](docs/playtests/README.md) (Portuguese)
- [New mystery dynamic (proposal)](docs/new-dynamics.md) (Portuguese)
- [Instructions for Claude Code](CLAUDE.md) (Portuguese)

## Privacy

No accounts, no chat, no ads and no trackers. The only typed text is the nickname (up to 20 characters), which never goes into logs and disappears when the room expires.

## License

To be defined by the project owner.
