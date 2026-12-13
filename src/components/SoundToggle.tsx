import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { setMuted, sounds, useMuted } from '../lib/sound';

export const SoundToggle: React.FC = () => {
  const muted = useMuted();
  return (
    <button
      type="button"
      aria-pressed={!muted}
      onClick={() => {
        setMuted(!muted);
        if (muted) sounds.chime();
      }}
      aria-label="Game sound"
      title={muted ? 'Turn sound on' : 'Turn sound off'}
      className="btn btn-sm ml-auto max-sm:w-10 max-sm:px-0!"
    >
      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      <span className="max-sm:hidden">{muted ? 'Sound off' : 'Sound on'}</span>
    </button>
  );
};
