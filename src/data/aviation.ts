import { RouteState } from '../lib/browser';

export interface LogEntry {
  /** The number, code or word the entry hangs on. */
  figure: string;
  title: string;
  /** What happened to the aircraft. */
  air: string;
  /** What it means for software. */
  code: string;
  source: { label: string; url: string };
  /** Where the same idea turns up on this site. */
  link?: { text: string; to: RouteState };
}

export const LOGBOOK: LogEntry[] = [
  {
    figure: '149 hours',
    title: 'Even the best airliner needs a reboot',
    air: 'In 2017 European regulators told Airbus A350 operators to power the aircraft down at least every 149 hours, after some avionics systems lost contact with each other in service.',
    code: 'Long uptime is a test case. Anything that counts, caches or queues behaves differently on day six than it did in a five-minute test.',
    source: { label: 'EASA', url: 'https://ad.easa.europa.eu/blob/EASA_AD_2017_0129.pdf/AD_2017-0129_1' },
    link: { text: 'Why that aircraft matters to me', to: { page: 'about' } },
  },
  {
    figure: '248 days',
    title: 'The counter that could switch off a 787',
    air: 'A Boeing 787 left powered for 248 days could lose all four main generators at once. The first fix, in 2015, was a mandatory restart.',
    code: 'A counter inside the generator control units overflowed. A signed 32-bit count of hundredths of a second runs out after 248.55 days, so you can guess the type.',
    source: { label: 'Federal Register', url: 'https://www.federalregister.gov/documents/2015/05/01/2015-10066/airworthiness-directives-the-boeing-company-airplanes' },
    link: { text: 'TICKR does its arithmetic in int64', to: { page: 'projects', projectId: 'tickr' } },
  },
  {
    figure: 'DVL',
    title: 'Two places, one key',
    air: 'In August 2023 a flight plan from Los Angeles to Paris passed two waypoints both called DVL: Devils Lake in North Dakota and Deauville in France. More than 1,500 UK flights were cancelled or delayed.',
    code: 'The software treated a name as unique when it wasn’t, then stopped to be safe. The backup read the same flight plan and stopped too, within 20 seconds. Redundancy doesn’t help when both copies share the bug.',
    source: { label: 'NATS', url: 'https://www.nats.aero/news/nats-report-into-air-traffic-control-incident-details-root-cause-and-solution-implemented/' },
  },
  {
    figure: 'ELAC ≠ SEC',
    title: 'Replicas that are different on purpose',
    air: 'The Airbus A320 is flown through two kinds of flight control computer, called ELAC and SEC, and either kind can keep the aircraft under control.',
    code: 'Identical replicas survive broken hardware but share every bug. Airbus made the two kinds dissimilar and runs four different pieces of software across them.',
    source: { label: 'Airbus, via LAAS', url: 'https://rtp21-sdf.laas.fr/Documents/03-11-05/05-Traverse.pdf' },
    link: { text: 'Verdis-Go replicates too, with identical copies', to: { page: 'projects', projectId: 'verdis-go' } },
  },
  {
    figure: 'Lower wins',
    title: 'Two aircraft elect a leader in mid-air',
    air: 'When two airliners get too close, their collision avoidance systems agree on who climbs and who descends, with nobody on the ground involved.',
    code: 'It’s distributed coordination over a radio link. Each aircraft has a unique 24-bit address, and if both choose the same direction, the addresses break the tie.',
    source: { label: 'MITRE', url: 'https://mitre.org/sites/default/files/pdf/06_0988.pdf' },
    link: { text: 'Keep them apart yourself in Radar', to: { page: 'hangar', game: 'radar' } },
  },
  {
    figure: '1.77',
    title: 'A type error at 41,000 feet',
    air: 'In 1983 an Air Canada 767 ran out of fuel mid-flight and glided to a former air base at Gimli that had become a drag strip.',
    code: 'The fuel was worked out with 1.77, the weight of a litre in pounds, for an aircraft that measured in kilograms. Both are just numbers until the unit is part of the type.',
    source: { label: 'CBC Archives', url: 'https://www.cbc.ca/archives/when-a-metric-mix-up-led-to-the-gimli-glider-emergency-1.4754039' },
    link: { text: 'The Deferra demo counts only whole paise', to: { page: 'projects', projectId: 'deferra' } },
  },
  {
    figure: '180°',
    title: 'The fighter that couldn’t cross a line',
    air: 'In February 2007 a group of F-22s flying from Hawaii to Japan lost navigation and communications at the International Date Line. They turned back, following their tanker aircraft.',
    code: 'Longitude jumps from 179.99° west to 180° east there. The software had never been told what to do when a coordinate wraps around.',
    source: { label: 'The Register', url: 'https://www.theregister.co.uk/2007/02/28/f22s_working_again/' },
  },
  {
    figure: '49.7 days',
    title: 'The timer that silenced Los Angeles',
    air: 'In September 2004 controllers in southern California could see their aircraft on radar but not talk to them, for around three hours.',
    code: 'The radio system counted down from 2³² milliseconds, which takes 49.7 days. Technicians were meant to restart it every 30 days, and one restart was missed. A runbook is not a fix.',
    source: { label: 'IEEE Spectrum', url: 'https://spectrum.ieee.org/lost-radio-contact-leaves-pilots-on-their-own' },
  },
  {
    figure: '1953',
    title: 'Online transactions began with airline seats',
    air: 'In 1953 an IBM salesman named Smith sat next to the president of American Airlines, also named Smith. They got talking, and the airline’s Smith asked for a proposal.',
    code: 'The result was SABRE, one of the first big real-time transaction systems. It took its architecture from an air-defence network and handled 84,000 telephone transactions a day.',
    source: { label: 'IBM', url: 'https://www.ibm.com/history/sabre' },
  },
  {
    figure: '4,096',
    title: 'Why no transponder code has an 8 in it',
    air: 'Controllers tell aircraft apart by a four-digit code the crew dials in. No digit ever goes above 7.',
    code: 'The code is 12 bits on the wire. In octal that’s four dials of three bits each, instead of twelve switches.',
    source: { label: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Aviation_transponder_interrogation_modes' },
    link: { text: 'Dial a few from memory in Readback', to: { page: 'hangar', game: 'readback' } },
  },
];

export type GameId = 'short-final' | 'radar' | 'one-runway' | 'baggage' | 'wind-check' | 'readback';

export const GAMES: { id: GameId; name: string; tagline: string }[] = [
  { id: 'short-final', name: 'Short Final', tagline: 'Land an A350-1000 on four lights.' },
  { id: 'radar', name: 'Radar', tagline: 'Draw the routes. Keep them apart.' },
  { id: 'one-runway', name: 'One Runway', tagline: 'A runway is a mutex. Schedule it.' },
  { id: 'baggage', name: 'Baggage', tagline: 'Send every bag to its plane. You’re the router.' },
  { id: 'wind-check', name: 'Wind Check', tagline: 'Read the weather, pick the runway.' },
  { id: 'readback', name: 'Readback', tagline: 'Repeat the clearance. It’s an ACK.' },
];

export function isGameId(value: string | undefined): value is GameId {
  return GAMES.some((g) => g.id === value);
}
