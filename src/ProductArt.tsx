import { useId } from 'react';
import type { ProductKind } from './shop';

type ProductArtProps = { kind: ProductKind; color: string; className?: string };

export default function ProductArt({ kind, color, className = '' }: ProductArtProps) {
  const id = useId().replace(/:/g, '');
  const glaze = `${id}-glaze`;
  const paper = `${id}-paper`;
  return (
    <svg className={`product-art ${className}`} viewBox="0 0 400 340" fill="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={glaze} x1="90" y1="90" x2="310" y2="280" gradientUnits="userSpaceOnUse">
          <stop stopColor={color} /><stop offset=".48" stopColor={color} /><stop offset="1" stopColor="#173b32" stopOpacity=".82" />
        </linearGradient>
        <linearGradient id={paper} x1="100" y1="80" x2="280" y2="290" gradientUnits="userSpaceOnUse">
          <stop stopColor="#f7f0de" /><stop offset="1" stopColor="#d8c6a3" />
        </linearGradient>
      </defs>
      <ellipse cx="202" cy="278" rx={kind === 'tray' ? 136 : 95} ry="13" fill="#173b32" opacity=".09" />
      {kind === 'cup' && <g>
        <path d="M267 138h16c43 0 49 73 6 87l-29 4" stroke={`url(#${glaze})`} strokeWidth="19" />
        <path d="M267 144h17c29 0 32 54 3 66l-21 4" stroke="#f4e6d0" strokeWidth="3" opacity=".45" />
        <path d="M119 117h151l-10 123c-3 31-122 34-128 0z" fill={`url(#${glaze})`} />
        <ellipse cx="194.5" cy="118" rx="75.5" ry="21" fill={color} />
        <ellipse cx="194.5" cy="119" rx="64" ry="14" fill="#453829" />
        <ellipse cx="195" cy="124" rx="57" ry="8" fill="#6e5033" />
        <path d="M137 140l8 98c2 13 15 16 27 18" stroke="#fff" strokeWidth="7" opacity=".2" strokeLinecap="round" />
        {[159, 181, 203, 225].map((y) => <path key={y} d={`M131 ${y}q62 19 133 0`} stroke="#fff" opacity=".11" strokeWidth="2" />)}
        <path d="M178 87c-16-17 15-23 1-40M207 80c-13-13 12-23 4-36" stroke="#fff" strokeWidth="3" opacity=".7" strokeLinecap="round" />
        <path d="M134 267h133" stroke="#173b32" opacity=".12" />
      </g>}
      {kind === 'lamp' && <g>
        <ellipse cx="205" cy="272" rx="78" ry="12" fill="#223f34" />
        <path d="M139 263q64-23 132 0v9H139z" fill={`url(#${glaze})`} />
        <path d="M202 147v107" stroke="#b9aa83" strokeWidth="10" />
        <path d="M200 150v101" stroke="#f0e6c9" strokeWidth="3" />
        <path d="M105 153c2-63 43-100 99-100s98 37 99 100z" fill={`url(#${glaze})`} />
        <ellipse cx="204" cy="154" rx="99" ry="13" fill="#d6c9a5" />
        <ellipse cx="204" cy="154" rx="85" ry="7" fill="#f9edcc" />
        <path d="M130 122c7-25 23-43 45-52" stroke="#fff" opacity=".24" strokeWidth="7" strokeLinecap="round" />
        <path d="M257 266c42 0 23 21 57 24" stroke="#555d46" strokeWidth="2" />
        <circle cx="247" cy="263" r="3" fill="#debf85" />
        <path d="M175 178l-29 61M230 178l29 61" stroke="#fff8d6" strokeWidth="2" opacity=".5" />
      </g>}
      {kind === 'bag' && <g>
        <path d="M148 127V93c0-54 105-54 105 0v34" stroke="#8b7657" strokeWidth="16" />
        <path d="M150 126V94c0-49 102-49 102 0v32" stroke="#ded0af" strokeWidth="10" />
        <path d="M117 117l166-5 19 161-173 7z" fill={`url(#${glaze})`} />
        <path d="M117 117l17 146-5 17-23-16z" fill="#99896b" />
        <path d="M137 128l136-4 15 138-149 6z" stroke="#e5d9bd" strokeDasharray="3 4" opacity=".65" />
        <path d="M161 111l4 26M246 108l4 26" stroke="#ddd1b8" strokeWidth="14" />
        <path d="M174 179l71-2 5 61-71 2z" fill="#f5eddc" opacity=".78" />
        <path d="M179 184l62-2 4 51-62 2z" stroke="#a79573" strokeDasharray="2 3" />
        <text x="210" y="211" textAnchor="middle" fill="#173b32" fontSize="13" fontFamily="Georgia, serif" letterSpacing="2" transform="rotate(-2 210 211)">DAYFORM</text>
        <path d="M151 148l10 96M271 137l13 109" stroke="#fff" opacity=".15" strokeWidth="3" />
      </g>}
      {kind === 'notebook' && <g transform="rotate(-11 200 180)">
        <path d="M124 78h147q8 0 8 9v180q0 9-10 9H124z" fill="#b9ad8f" />
        <path d="M132 85h139v180H132z" fill={`url(#${paper})`} />
        {[250, 254, 258, 262, 266].map((y) => <path key={y} d={`M134 ${y}h135`} stroke="#a7987c" opacity=".5" />)}
        <path d="M116 73h149q7 0 7 8v174H116z" fill={`url(#${glaze})`} />
        <path d="M127 74v179" stroke="#173b32" opacity=".27" strokeWidth="3" />
        <path d="M250 74v180" stroke="#d4b583" strokeWidth="5" />
        <rect x="155" y="109" width="72" height="58" rx="1" fill="#f4efdf" />
        <text x="191" y="132" textAnchor="middle" fill="#173b32" fontSize="11" fontFamily="Georgia, serif" letterSpacing="2">FIELD NOTES</text>
        <path d="M173 145h35" stroke="#99845d" />
        <text x="191" y="156" textAnchor="middle" fill="#685d48" fontSize="7" fontFamily="monospace" letterSpacing="1">EVERYDAY / 01</text>
        <path d="M138 216h20" stroke="#efe3c6" opacity=".45" />
        <path d="M279 109l10 146" stroke="#b99962" strokeWidth="7" strokeLinecap="round" />
        <path d="M289 255l-3 11-5-10" fill="#695c46" />
      </g>}
      {kind === 'tray' && <g>
        <path d="M72 199l204-86 62 87-195 81z" fill="#82613f" />
        <path d="M72 187l204-84 62 85-195 80z" fill={`url(#${glaze})`} />
        <path d="M89 188l183-71 48 68-175 67z" fill="#c09c6d" />
        <path d="M98 187l171-65 42 60-163 61z" fill="#cfae7e" />
        <path d="M99 186l171-65M148 243l163-61" stroke="#f5ddb2" strokeWidth="2" opacity=".6" />
        {[0, 1, 2, 3, 4].map((n) => <path key={n} d={`M${118 + n * 13} ${197 + n * 7}q66-44 155-60`} stroke="#a37848" opacity=".24" strokeWidth="1.5" />)}
        <ellipse cx="210" cy="183" rx="32" ry="15" fill="#725234" opacity=".2" />
        <ellipse cx="210" cy="175" rx="28" ry="14" fill="#f4ebd9" />
        <path d="M182 167v11q28 21 56 0v-11" fill="#e6d6ba" />
        <ellipse cx="210" cy="167" rx="28" ry="13" fill="#f5eddd" />
        <ellipse cx="210" cy="167" rx="20" ry="8" fill="#bba486" />
        <path d="M128 195q10-34 41-36" stroke="#617650" strokeWidth="3" />
        <path d="M137 179q-18-25 5-25 9 13-5 25M151 169q0-25 20-20-1 20-20 20" fill="#72835b" />
      </g>}
      {kind === 'bottle' && <g>
        <path d="M171 63h58v38c0 14 23 20 23 42v107c0 30-104 30-104 0V143c0-22 23-28 23-42z" fill={`url(#${glaze})`} />
        <path d="M170 64q29-12 60 0v24q-30 12-60 0z" fill="#bcaf8e" />
        <ellipse cx="200" cy="63" rx="30" ry="8" fill="#ddceb0" />
        <path d="M177 69v18M184 71v18M192 73v18M200 73v18M208 73v18M216 71v18M223 69v18" stroke="#938369" opacity=".5" />
        <path d="M175 114c-12 13-14 20-14 34v92" stroke="#fff" opacity=".23" strokeWidth="7" strokeLinecap="round" />
        <rect x="159" y="164" width="82" height="53" fill="#f1ecdb" opacity=".91" />
        <text x="200" y="186" textAnchor="middle" fill="#173b32" fontSize="13" fontFamily="Georgia, serif" letterSpacing="2">TAKE IT SLOW</text>
        <path d="M187 197h26" stroke="#9e7953" />
        <text x="200" y="208" textAnchor="middle" fill="#695d4b" fontSize="7" fontFamily="monospace" letterSpacing="2">DAYFORM / 500</text>
        <path d="M225 255q-24 8-50 0" stroke="#fff" opacity=".16" strokeWidth="2" />
      </g>}
    </svg>
  );
}

export function StillLife() {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="still-life" viewBox="0 0 700 600" fill="none" role="img" aria-label="午后桌面静物：暖光台灯、陶杯、书本与一枝植物" focusable="false">
      <defs>
        <linearGradient id={`${id}-wall`} x1="65" y1="0" x2="610" y2="590" gradientUnits="userSpaceOnUse"><stop stopColor="#e9e5d7" /><stop offset="1" stopColor="#d9d9c7" /></linearGradient>
        <linearGradient id={`${id}-wood`} x1="90" y1="380" x2="550" y2="600" gradientUnits="userSpaceOnUse"><stop stopColor="#c2a986" /><stop offset="1" stopColor="#a18a65" /></linearGradient>
        <linearGradient id={`${id}-lamp`} x1="210" y1="173" x2="462" y2="273" gradientUnits="userSpaceOnUse"><stop stopColor="#5a7053" /><stop offset="1" stopColor="#203e33" /></linearGradient>
        <linearGradient id={`${id}-cup`} x1="446" y1="350" x2="541" y2="443" gradientUnits="userSpaceOnUse"><stop stopColor="#c58d6b" /><stop offset="1" stopColor="#98624a" /></linearGradient>
        <pattern id={`${id}-grain`} width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".6" fill="#173b32" opacity=".08" /><circle cx="6" cy="5" r=".5" fill="#fff" opacity=".32" /></pattern>
      </defs>
      <path d="M81 572V247C81 112 182 40 303 40s222 72 222 207v325z" fill={`url(#${id}-wall)`} />
      <path d="M390 54v323M81 263h444" stroke="#f5f2e9" strokeWidth="9" />
      <path d="M397 72l121 127v63H397zM91 272l242 261H198L83 397z" fill="#faf8e9" opacity=".46" />
      <path d="M119 471l172-101 313 67-175 140z" fill={`url(#${id}-wood)`} />
      <path d="M119 471v16l310 105v-15z" fill="#937854" />
      <path d="M429 577l175-140v15L429 592z" fill="#aa916c" />
      <path d="M147 483v106M562 472v113" stroke="#957f5e" strokeWidth="16" />
      {[0, 1, 2, 3, 4].map((n) => <path key={n} d={`M${163 + n * 36} ${450 + n * 8}l158 40`} stroke="#765f42" opacity=".13" />)}
      <ellipse cx="319" cy="424" rx="111" ry="21" fill="#3b4933" opacity=".13" />
      <path d="M258 421q51-25 102 0v10H258z" fill="#284235" />
      <ellipse cx="309" cy="421" rx="51" ry="12" fill="#607451" />
      <path d="M308 248v165" stroke="#b3a67f" strokeWidth="10" />
      <path d="M305 251v157" stroke="#e7dec1" strokeWidth="3" />
      <path d="M203 265c1-75 47-113 108-113s108 38 108 113z" fill={`url(#${id}-lamp)`} />
      <ellipse cx="311" cy="265" rx="108" ry="15" fill="#c2b991" />
      <ellipse cx="311" cy="266" rx="93" ry="9" fill="#f5e9bf" />
      <path d="M231 226q16-42 55-55" stroke="#bbc6a7" opacity=".35" strokeWidth="7" strokeLinecap="round" />
      <path d="M272 284l-51 106M348 284l44 106" stroke="#fff7d7" opacity=".6" strokeWidth="2" />
      <path d="M323 459l86-37 88 29-81 41z" fill="#ae7257" />
      <path d="M323 453l86-35 88 27-81 40z" fill="#ede4cc" />
      <path d="M323 448l86-35 88 27-81 40z" fill="#264c40" />
      <path d="M337 451l75-30" stroke="#92a48b" opacity=".5" />
      <path d="M398 433l30 9" stroke="#c7b78c" strokeWidth="3" />
      <ellipse cx="486" cy="433" rx="62" ry="12" fill="#6e583c" opacity=".17" />
      <path d="M529 362h9c28 0 34 46 2 53l-13 2" stroke="#a56f51" strokeWidth="12" />
      <path d="M449 354h84l-6 64c-2 21-70 21-72 0z" fill={`url(#${id}-cup)`} />
      <ellipse cx="491" cy="354" rx="42" ry="12" fill="#cc9878" />
      <ellipse cx="491" cy="355" rx="35" ry="8" fill="#654630" />
      <path d="M461 368l4 45" stroke="#e4b695" opacity=".45" strokeWidth="4" strokeLinecap="round" />
      <path d="M482 331c-11-16 16-22 5-42" stroke="#fcf9ef" opacity=".85" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="552" cy="391" rx="35" ry="10" fill="#304a35" opacity=".13" />
      <path d="M531 328h41l8 52c-2 20-59 20-58 0z" fill="#e8ddc4" />
      <ellipse cx="551" cy="328" rx="20" ry="7" fill="#d1c4a8" />
      <path d="M550 329c-7-50 11-104 38-144M548 301c-28-17-41-43-39-74M558 266c31-8 49-22 58-41" stroke="#657448" strokeWidth="3" strokeLinecap="round" />
      <path d="M558 272c-8-28 5-44 21-41 5 19-2 33-21 41M571 226c-5-26 11-44 27-40 2 21-8 34-27 40M585 197c-3-23 9-36 26-33 0 19-9 28-26 33M547 285c-31-2-47-20-42-38 22-2 39 15 42 38M513 251c-23-6-32-23-24-37 21 4 30 18 24 37M581 253c2-24 18-34 35-26-6 20-20 28-35 26" fill="#6e8154" />
      <path d="M616 225c-2-23 12-36 26-30 2 17-11 31-26 30" fill="#8b9567" />
      <path d="M131 527l48 16" stroke="#6e7150" strokeWidth="2" />
      <path d="M146 532q-9-21-21-12 4 13 21 12M161 538q5-24 18-14-4 15-18 14" fill="#72805a" />
      <path d="M81 572V247C81 112 182 40 303 40s222 72 222 207v325z" fill={`url(#${id}-grain)`} />
      <circle cx="112" cy="94" r="34" stroke="#a66c50" strokeWidth="1" />
      <text x="112" y="91" textAnchor="middle" fill="#a66c50" fontSize="10" fontFamily="Georgia, serif" letterSpacing="2">SLOW</text>
      <text x="112" y="106" textAnchor="middle" fill="#a66c50" fontSize="10" fontFamily="Georgia, serif" letterSpacing="2">LIVING</text>
    </svg>
  );
}
