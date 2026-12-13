# Rounak Dey — Portfolio

Personal portfolio website for Rounak Dey (`ricky16x`), showcasing projects, experience, research, and resume.

Live at: [https://ricky16x.github.io](https://ricky16x.github.io)

The site is drawn as a flight chart: each project is a route, and the route colours carry through every page. Colours and themes live in `src/index.css`; content lives in `src/data/portfolio.ts`.

The Hangar (`/hangar/`) holds six small aviation games and a logbook of sourced stories that are each about both aircraft and software. Their rules are pure functions in `src/lib/aviation.ts`, `radar.ts` and `autopilot.ts`, the stars they award are in `src/lib/stars.ts`, and the facts live in `src/data/aviation.ts`.

Sounds are generated with Web Audio in `src/lib/sound.ts`, and Captain Kernel, who tells the stories, is an SVG in `src/components/CaptainArt.tsx`. There are nine easter eggs, tracked in `src/lib/eggs.ts`.

Every project has its own chart, drawn in `src/components/Schematic.tsx`.

Every page has its own address. The build writes one HTML file per page with its own title and link preview (`src/lib/pages.ts`), and old `#/` links still work. Link preview pictures are in `public/assets/og/`.

## Local Preview

```bash
npm install
npm run dev
```

## License

MIT — see [LICENSE](LICENSE).
