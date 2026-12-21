import React, { useState } from 'react';

/** The owner's GitHub picture, or their initial if it won't load. */
export const Avatar: React.FC<{ owner: string; className?: string }> = ({ owner, className = '' }) => {
  const [failedFor, setFailedFor] = useState<string | null>(null);
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden bg-elevated font-black uppercase ${className}`}>
      {failedFor === owner ? (
        owner[0]
      ) : (
        <img
          src={`https://github.com/${owner}.png?size=96`}
          alt=""
          loading="lazy"
          onError={() => setFailedFor(owner)}
          className="h-full w-full object-cover"
        />
      )}
    </span>
  );
};
