import { ACHIEVEMENTS, COURSEWORK, EDUCATION, EXPERIENCES, FIXES, getEmail, OPEN_SOURCE, PROFILE, PROJECTS, SKILL_GROUPS } from '../data/portfolio';
import { escapeHtml as text, PLAIN_URL, SITE_URL } from './pages';

const link = (url: string, label: string) => `<a href="${text(url)}">${text(label)}</a>`;
const list = (items: string[]) => `<ul>\n${items.map((item) => `<li>${item}</li>`).join('\n')}\n</ul>`;
const section = (id: string, title: string, body: string) => `<h2 id="${id}">${title}</h2>\n${body}`;

/** "https://github.com/pgmoneta/pgmoneta/pull/1995" as "pgmoneta #1995". */
const pullName = (url: string) => url.replace(/^.*\/([^/]+)\/pull\/(\d+)$/, '$1 #$2');

/** The portfolio as one page of plain HTML: no styles, no scripts. It reads the same data as the rest of the site. */
export function renderPlain(): string {
  // Written out, so address collectors don't pick it up
  const email = getEmail().replace('@', ' [at] ').replaceAll('.', ' [dot] ');
  const sections: [id: string, title: string, body: string][] = [
    ['education', 'Education', list(EDUCATION.map((e) => `${text(e.degree)}, ${text(e.school)}, ${text(e.period)}`))],
    [
      'experience',
      'Experience and research',
      EXPERIENCES.map((e) => `<h3>${text(e.role)}, ${text(e.org)}</h3>\n<p>${text(e.period)}. ${text(e.location)}.</p>\n${list(e.highlights.map(text))}`).join('\n'),
    ],
    [
      'projects',
      'Projects',
      PROJECTS.map((p) => {
        const links = [link(p.github, 'code'), ...(p.demo ? [link(p.demo, 'live')] : []), link(`/projects/${p.id}/`, 'details')].join(', ');
        return `<h3>${text(p.name)} (${p.endDate})</h3>\n<p>${text(p.description)}<br>\n<i>${text(p.stack.join(', '))}</i><br>\n[${links}]</p>`;
      }).join('\n'),
    ],
    [
      'open-source',
      'Open source',
      list([
        ...FIXES.map((f) => `${link(f.pull, pullName(f.pull))}: ${text(f.broken)} ${text(f.fix)}`),
        ...OPEN_SOURCE.filter((o) => !FIXES.some((f) => f.pull.includes(`/${o.repo}/`))).map((o) => `${link(`https://github.com/${o.repo}`, o.name)}: ${text(o.detail)}`),
      ]) + `\n<p>${link('/open-source/', 'Everything I have opened, with its current status')}</p>`,
    ],
    ['coursework', 'Coursework', list(COURSEWORK.map((c) => `${link(c.url, c.name)} (${text(c.status)}): ${text(c.detail)}`))],
    ['awards', 'Exams and contests', list(ACHIEVEMENTS.map((a) => `${text(a.title)}: ${text(a.detail)}`))],
    ['skills', 'Skills', list(SKILL_GROUPS.map((g) => `${text(g.category)}: ${text(g.items.join(', '))}`))],
  ];

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${text(PROFILE.name)}</title>
<meta name="description" content="${text(PROFILE.summary)}">
<link rel="canonical" href="${SITE_URL}${PLAIN_URL}">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
</head>
<body>
<h1>${text(PROFILE.name)}</h1>
<p>
B.Tech student, Computer Science and Engineering<br>
${text(EDUCATION[0].school)}<br>
${text(PROFILE.location)}
</p>
<p>
Email: ${text(email)}<br>
${link(PROFILE.resumeUrl, 'Resume (PDF)')} | ${link(PROFILE.github, 'GitHub')} | ${link(PROFILE.linkedin, 'LinkedIn')} | ${link('/', 'The full website')}
</p>
<hr>
<p>I’m a computer science student at IIIT Delhi, graduating in 2027. I mostly write backend code, in Go and Java, and I’ve researched Android malware at the Network Security Lab.</p>
<p>${sections.map(([id, title]) => link(`#${id}`, title)).join(' | ')}</p>
${sections.map((s) => section(...s)).join('\n\n')}
<hr>
<p>Resume last updated ${text(PROFILE.resumeUpdated)}. ${link('#', 'Back to top')}</p>
</body>
</html>
`;
}
