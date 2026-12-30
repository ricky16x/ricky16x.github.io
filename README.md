# Rounak Dey — Portfolio

Personal portfolio website for Rounak Dey (`ricky16x`), showcasing projects, experience, research, and resume.

Live at: [https://ricky16x.github.io](https://ricky16x.github.io)

The home page opens on a lit horizon with an A350 following it, then a card for each of the four main systems. Each project has a line colour that carries through every page. Everything is set in Archivo. The look of the pages lives in `src/after-dark.css`, colours and themes in `src/index.css`, and content in `src/data/portfolio.ts`. Reduced motion settings are respected.

The Hangar (`/hangar/`) holds six small aviation games and a logbook of sourced stories that are each about both aircraft and software. Their rules are pure functions in `src/lib/aviation.ts`, `radar.ts` and `baggage.ts`, the stars they award are in `src/lib/stars.ts`, and the facts live in `src/data/aviation.ts`.

The games take their colours from the theme (`.scene` in `src/after-dark.css`, and `src/lib/scene.ts` for the ones on a canvas). Flights use real airlines, each with an aircraft it flies: `FLEET` in `src/lib/aviation.ts`. An airline that speaks in Readback also needs a recording in `voice.mp3`.

Sounds are generated with Web Audio in `src/lib/sound.ts`. The tower and cockpit voices are joined together from single words in `src/assets/voice.mp3` (made with FreeTTS.ai), and `src/data/voice.json` says where each word is.

Captain Kernel, who tells the stories, is an SVG in `src/components/CaptainArt.tsx`. There are nine easter eggs, tracked in `src/lib/eggs.ts`.

Every project has its own chart, drawn in `src/components/Schematic.tsx`.

Every page has its own address. The build writes one HTML file per page with its own title and link preview (`src/lib/pages.ts`), and old `#/` links still work. Link preview pictures are in `public/assets/og/`.

`/plain/` is the whole portfolio as one page of plain HTML, with no styles or scripts. It is written by `src/lib/plain.ts` from the same data.

Live weather on the home page, in Wind Check and in the terminal comes from [Open-Meteo](https://open-meteo.com/) (`src/lib/weather.ts`). The city comes from the visitor’s IP address through [GeoJS](https://www.geojs.io/), then [ipwho.is](https://ipwho.is/) if that doesn’t know the city. If neither knows the city, it uses the country’s capital (`src/data/capitals.json`, from [GeoNames](https://www.geonames.org/), CC BY 4.0), and New Delhi if nothing is known. Neither needs a key.

Wind Check uses the real runways of about 4,900 airports, from [OurAirports](https://ourairports.com/data/) (public domain). It has every airport in India with known runways, and [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL) fills in the ones OurAirports doesn’t cover. `npm run airports` rebuilds `src/data/airports.json` (large airports and India, enough for practice) and `src/data/airports-more.json` (the rest, loaded for live wind).

The Open source page lists issues and pull requests opened on other people’s projects, read live from GitHub’s public search (`src/lib/contributions.ts`). If GitHub doesn’t answer, it shows the list saved in `src/data/contributions.json`; `npm run contributions` saves a new one. The write-ups at the top of that page are `FIXES` in `src/data/portfolio.ts`; only their status is live. The Open source rows on the Projects page read their status from the same search, and show a plain GitHub link if it doesn’t answer.

## Local Preview

```bash
npm install
npm run dev
```

## License

MIT — see [LICENSE](LICENSE).
