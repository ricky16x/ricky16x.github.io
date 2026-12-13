import React from 'react';

const INK = '#1d1838';
const SKIN = '#b9774c';
const SHADE = '#9c5f39';
const COAT = '#27346f';

/** Captain Kernel, drawn in ink and flat colour. `waving` moves the arm. */
export const CaptainArt: React.FC<{ waving?: boolean; bust?: boolean; className?: string }> = ({
  waving = false,
  bust = false,
  className,
}) => (
  <svg viewBox={bust ? '40 18 120 138' : '0 0 206 236'} className={`${bust ? '' : 'overflow-visible'} ${className ?? ''}`} aria-hidden="true">
    <g stroke={INK} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      {/* Raised arm, behind the coat */}
      {!bust && (
        <g className={waving ? 'captain-wave' : undefined}>
          <path d="M146 196C160 186 170 170 173 148L191 152C190 180 178 206 158 222Z" fill={COAT} />
          <path d="M171 152L193 156L194 146L173 142Z" fill="#fff" />
          <path d="M174 143C171 133 168 127 164 121C161 116 167 112 171 117L177 125C175 115 174 107 174 101C174 95 181 95 182 101L184 118C185 109 186 102 188 97C190 92 196 94 195 99L193 119C195 113 197 109 199 106C202 102 207 105 205 110C202 119 199 132 194 146Z" fill={SKIN} />
        </g>
      )}

      {/* Coat, shirt and tie */}
      <path d="M20 238C20 196 34 180 66 171L100 164L134 171C166 180 178 196 178 238Z" fill={COAT} />
      <path d="M78 168L100 214L123 168L112 158H88Z" fill="#fff" />
      <path d="M94 182L100 176L107 182L104 190L110 226L101 238L91 226L97 190Z" fill="#e6178f" />
      <path d="M78 167L64 186L80 192L74 203L98 238M123 167L137 186L121 192L127 203L103 238" fill="none" />
      {/* Four stripes on each shoulder */}
      <path d="M36 190L55 177M33 197L58 180M31 204L61 184M30 211L64 188M165 190L146 177M168 197L143 180M170 204L140 184M171 211L137 188" stroke="#ffc832" strokeWidth="2.6" />
      {/* Wings badge */}
      <path d="M127 212C133 207 140 206 148 208C143 214 136 216 127 212ZM127 212C121 207 119 207 114 208" fill="#ffc832" strokeWidth="2" />

      <g>
        {/* Neck and ears */}
        <path d="M84 138V164C92 174 108 174 117 164V138Z" fill={SHADE} />
        <path d="M60 99C51 95 48 105 52 113C55 120 62 121 65 117Z" fill={SKIN} />
        <path d="M140 99C149 95 152 105 148 113C145 120 138 121 135 117Z" fill={SKIN} />
        {/* Face */}
        <path d="M62 76C60 112 64 130 78 144C90 155 111 155 123 144C136 130 140 112 138 76Z" fill={SKIN} />
        {/* Hair at the sides */}
        <path d="M60 74C57 86 58 96 62 103C66 96 67 88 70 79ZM140 74C143 86 142 96 138 103C134 96 133 88 130 79Z" fill={INK} />
        {/* Cheeks */}
        <g stroke="none">
          <ellipse cx="74" cy="120" rx="8" ry="5" fill="#e2815d" opacity="0.55" />
          <ellipse cx="127" cy="120" rx="8" ry="5" fill="#e2815d" opacity="0.55" />
        </g>
        {/* Eyes */}
        <g className="captain-blink">
          <path d="M74 102C78 95 87 95 91 102C87 108 78 108 74 102ZM110 102C114 95 123 95 127 102C123 108 114 108 110 102Z" fill="#fff" strokeWidth="2.4" />
          <circle cx="84" cy="102" r="3.6" fill={INK} stroke="none" />
          <circle cx="120" cy="102" r="3.6" fill={INK} stroke="none" />
          <circle cx="85.4" cy="100.5" r="1.2" fill="#fff" stroke="none" />
          <circle cx="121.4" cy="100.5" r="1.2" fill="#fff" stroke="none" />
        </g>
        {/* Nose */}
        <path d="M101 101C100 109 96 114 97 118C99 121 104 121 107 119" fill="none" strokeWidth="2.8" />
        {/* Closed smile and moustache */}
        <path d="M88 135C94 142 108 142 114 134" fill="none" strokeWidth="2.8" />
        <path d="M101 124C94 121 86 124 81 131C89 133 96 131 101 128C106 131 113 133 121 130C116 123 108 121 101 124Z" fill={INK} strokeWidth="1.5" />

        {/* Cap */}
        <path d="M50 56C44 36 66 22 100 22C135 22 157 36 151 56C146 66 139 70 138 73H62C61 70 54 66 50 56Z" fill="#fff" />
        <path d="M50 56C70 48 131 48 151 56" fill="none" strokeWidth="2" opacity="0.35" />
        <path d="M61 68C85 62 116 62 139 68L140 81C115 75 86 75 60 81Z" fill={COAT} />
        <path d="M59 80C85 73 116 73 141 80C139 92 121 90 100 90C79 90 61 92 59 80Z" fill={INK} />
        <path d="M74 82C90 78 110 78 124 81" fill="none" stroke="#6d6a96" strokeWidth="2.4" />
        {/* The site’s R as a cap badge */}
        <circle cx="100" cy="58" r="10.5" fill="#ffc832" strokeWidth="2.6" />
        <path d="M95.5 63V53H102A3.2 3.2 0 0 1 102 59.500H97.500L104.500 63.500" fill="none" strokeWidth="2.4" />
      </g>
    </g>
  </svg>
);
