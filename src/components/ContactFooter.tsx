import React, { useState } from 'react';
import { FileText } from 'lucide-react';
import { getEmail, getPhone, getTelHref, PROFILE } from '../data/portfolio';
import { GitHubIcon, LinkedInIcon } from './Icons';

/** One radio: what it is tuned to, and a key to use it. */
const Radio: React.FC<{ name: string; label: string; href: string; value: string; children: React.ReactNode }> = ({ name, label, href, value, children }) => (
  <div className="grid grid-cols-[1fr_auto] items-end gap-x-3 sm:grid-cols-[4.5rem_1fr_auto] sm:items-center">
    <span className="max-sm:col-span-2 max-sm:mb-1">
      <span className="font-bold">{name}</span>
      <span className="text-sm text-white/80 max-sm:ml-2 sm:block">{label}</span>
    </span>
    <a href={href} className="radio-window">
      {value}
    </a>
    {children}
  </div>
);

/** The end of every page is the pedestal between the pilots: radios to reach me, and the thrust levers to go round again. */
export const ContactFooter: React.FC<{ onCopy: (text: string, label: string) => void }> = ({ onCopy }) => {
  const [thrust, setThrust] = useState(false);

  const goAround = () => {
    setThrust(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => setThrust(false), 1800);
  };

  return (
    <footer className="pedestal mt-12 border-t-8 border-[#171b22] pb-20 text-white lg:pb-0">
      <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-8 px-6 py-10 sm:px-10 lg:grid-cols-[1fr_auto]">
        <section className="module">
          <h2 className="text-2xl">Contact</h2>
          <p className="mb-5 text-white/85">Email is the quickest way to reach me.</p>
          <div className="space-y-4">
            <Radio name="VHF 1" label="Email" href={`mailto:${getEmail()}`} value={getEmail()}>
              <button type="button" onClick={() => onCopy(getEmail(), 'Email')} aria-label="Copy email address" className="korry">
                Copy
              </button>
            </Radio>
            <Radio name="VHF 2" label="Phone" href={getTelHref()} value={getPhone()}>
              <button type="button" onClick={() => onCopy(getPhone(), 'Phone number')} aria-label="Copy phone number" className="korry">
                Copy
              </button>
            </Radio>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-2.5 sm:max-w-md">
            <a href={PROFILE.github} target="_blank" rel="noreferrer" className="korry">
              <GitHubIcon /> GitHub
            </a>
            <a href={PROFILE.linkedin} target="_blank" rel="noreferrer" className="korry">
              <LinkedInIcon /> LinkedIn
            </a>
            <a href={PROFILE.resumeUrl} target="_blank" rel="noreferrer" className="korry">
              <FileText className="h-4 w-4" /> Resume
            </a>
          </div>
        </section>

        <button type="button" onClick={goAround} className="module group flex flex-col items-center max-lg:pr-20 lg:w-64">
          <svg viewBox="0 0 200 190" className="w-44" aria-hidden="true">
            {[
              ['TO GA', 22],
              ['FLX', 58],
              ['CL', 94],
              ['0', 164],
            ].map(([mark, y]) => (
              <g key={mark}>
                <path d={`M52 ${y}h96`} stroke="#8b97a5" strokeWidth="1.5" />
                <text x="42" y={Number(y) + 5} textAnchor="end" fontSize="13" fontWeight="700" fill="#fff">
                  {mark}
                </text>
              </g>
            ))}
            {[74, 126].map((x) => (
              <g key={x}>
                <rect x={x - 5} y="14" width="10" height="160" rx="5" fill="#0a0c0f" />
                <g className="thrust-lever" style={{ transform: `translateY(${thrust ? 22 : 94}px)` }}>
                  <rect x={x - 19} y="-13" width="38" height="26" rx="7" fill="#d8dee5" />
                  <path d={`M${x - 12}-4h24M${x - 12} 4h24`} stroke="#8b97a5" strokeWidth="2.5" />
                </g>
              </g>
            ))}
          </svg>
          <span className="mt-2 text-lg font-bold group-hover:underline">Go around</span>
          <span className="text-sm text-white/85">Back to the top</span>
        </button>
      </div>
    </footer>
  );
};
