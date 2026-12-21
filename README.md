# Rounak Dey — Portfolio

Personal portfolio website for Rounak Dey (`ricky16x`), showcasing projects, experience, research, and resume.

Live at: [https://ricky16x.github.io](https://ricky16x.github.io)

The home page opens on a cockpit display flying by moonlight from project to project (`src/components/ForwardView.tsx`). The cloud is volumetric, drawn in a WebGL shader (`src/lib/clouds.ts`), with a still picture where WebGL 2 is missing or slow. Each project has a route colour that carries through every page. The home page is set in [B612](https://b612-font.com/), made for Airbus cockpit screens, and the other pages in Archivo. Colours and themes live in `src/index.css`; content lives in `src/data/portfolio.ts`.

The Hangar (`/hangar/`) holds six small aviation games and a logbook of sourced stories that are each about both aircraft and software. Their rules are pure functions in `src/lib/aviation.ts`, `radar.ts` and `baggage.ts`, the stars they award are in `src/lib/stars.ts`, and the facts live in `src/data/aviation.ts`.

Sounds are generated with Web Audio in `src/lib/sound.ts`. The tower and cockpit voices are joined together from single words in `src/assets/voice.mp3` (made with FreeTTS.ai), and `src/data/voice.json` says where each word is.

Captain Kernel, who tells the stories, is an SVG in `src/components/CaptainArt.tsx`. There are nine easter eggs, tracked in `src/lib/eggs.ts`.

Every project has its own chart, drawn in `src/components/Schematic.tsx`.

Every page has its own address. The build writes one HTML file per page with its own title and link preview (`src/lib/pages.ts`), and old `#/` links still work. Link preview pictures are in `public/assets/og/`.

Live weather on the home page, in Wind Check and in the terminal comes from [Open-Meteo](https://open-meteo.com/) (`src/lib/weather.ts`). The city comes from the visitor’s IP address through [GeoJS](https://www.geojs.io/), then [ipwho.is](https://ipwho.is/) if that doesn’t know the city. If neither knows the city, it uses the country’s capital (`src/data/capitals.json`, from [GeoNames](https://www.geonames.org/), CC BY 4.0), and New Delhi if nothing is known. Neither needs a key.

Wind Check uses the real runways of about 4,200 airports, from [OurAirports](https://ourairports.com/data/) (public domain). `npm run airports` rebuilds `src/data/airports.json`.

The Open source page lists issues and pull requests opened on other people’s projects, read live from GitHub’s public search (`src/lib/contributions.ts`). If GitHub doesn’t answer, it shows the list saved in `src/data/contributions.json`; `npm run contributions` saves a new one. The write-ups at the top of that page are `FIXES` in `src/data/portfolio.ts`; only their status is live. The Open source rows on the Projects page read their status from the same search, and show a plain GitHub link if it doesn’t answer.

## Local Preview

```bash
npm install
npm run dev
```

## License

MIT — see [LICENSE](LICENSE).
