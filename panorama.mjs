// The panorama is drawn once at build time. All geometry is deterministic.
export function panorama() {
  let seed=54551
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const dot=(x,y,r,c,o)=>'<circle cx="'+Math.round(x)+'" cy="'+Math.round(y)+'" r="'+r+'" fill="'+c+'" opacity="'+o+'"/>'
  const tree=(x,y,h,c)=>'<use href="#fir" fill="'+c+'" transform="translate('+Math.round(x)+' '+Math.round(y)+') scale('+(h/120).toFixed(2)+')"/>'
  const forest=(x,w,n,base,h,c)=>repeat(n,i=>{
    const at=x+w*(i+random())/n
    return tree(at,base(at),h*(.4+.66*random()),c)
  })
  const window=(x,y,w,h)=>'<g transform="translate('+x+' '+y+')"><rect width="'+w+'" height="'+h+'" fill="#ffbb5d" stroke="#522d31" stroke-width="3"/><rect width="'+(w-4)+'" height="'+(h*.57)+'" x="2" y="1" fill="#fff2b7"/><path stroke="#743e2d" stroke-width="1.7" d="M0 '+h*.6+'H'+w+'M'+w/2+' 0v'+h+'"/><path d="M-3 '+h+'h'+(w+6)+'" stroke="#eee3c8" stroke-width="3"/></g>'
  return `<svg class="panorama" aria-hidden="true" viewBox="0 0 1600 480" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="dusk" x2="0" y2="1">
      <stop stop-color="#0b1935"/><stop offset=".25" stop-color="#193766"/>
      <stop offset=".46" stop-color="#668cc4"/><stop offset=".63" stop-color="#f8a98a"/>
      <stop offset="1" stop-color="#f5d8c1"/>
    </linearGradient>
    <linearGradient id="shadow" x2="1" y2="0">
      <stop stop-color="#0b1935"/><stop offset=".34" stop-color="#0b1935" stop-opacity="1"/>
      <stop offset=".43" stop-color="#0b1935" stop-opacity=".89"/><stop offset=".61" stop-color="#0b1935" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="ribbon" x1=".3" y1="0" x2=".37" y2="1">
      <stop stop-color="#4dcad6" stop-opacity="0"/><stop offset=".58" stop-color="#54e4d3" stop-opacity=".15"/>
      <stop offset=".93" stop-color="#73ffd1" stop-opacity=".65"/><stop offset="1" stop-color="#baffdc" stop-opacity=".16"/>
    </linearGradient>
    <linearGradient id="icewall" x2="0" y2="1">
      <stop stop-color="#ffe2bf"/><stop offset=".5" stop-color="#e1d4da"/><stop offset="1" stop-color="#6c91ba"/>
    </linearGradient>
    <linearGradient id="glacial" x2=".4" y2="1">
      <stop stop-color="#728eb8"/><stop offset=".65" stop-color="#34568b"/><stop offset="1" stop-color="#17375f"/>
    </linearGradient>
    <radialGradient id="warm"><stop stop-color="#ffb34c" stop-opacity=".9"/><stop offset=".42" stop-color="#ffb047" stop-opacity=".42"/><stop offset="1" stop-color="#ff8758" stop-opacity="0"/></radialGradient>
    <radialGradient id="moonlit"><stop stop-color="#ffe8be" stop-opacity=".9"/><stop offset=".4" stop-color="#ffecc8" stop-opacity=".29"/><stop offset="1" stop-color="#ffc37f" stop-opacity="0"/></radialGradient>
    <filter id="speckle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".66" numOctaves="3" stitchTiles="stitch" seed="8"/><feColorMatrix type="saturate" values="0"/></filter>
    <pattern id="texture" width="120" height="120" patternUnits="userSpaceOnUse"><rect width="120" height="120" filter="url(#speckle)"/></pattern>
    <pattern id="boards" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#9c4e32"/><path d="M0 1h5" stroke="#5c3540" stroke-width="1.5"/></pattern>
    <g id="fir">
      <path d="M-2 0v-15l-24 5 9-10-13 2 15-15-9 2 13-15-10 4 10-15-6 1 10-16-7 4 9-18-5 3 7-16-4 1 7-22 6 25-3-1 7 12-4-1 7 16-6-1 10 17-8-4 11 16-6-2 11 14-10-3 14 16-10-4 7 9-25-5V0Z"/>
      <path d="m-2-105 1-9 4 18-3-5-6 13 4-16ZM-13-69l13-16-5 12-4 1-7 13ZM-19-44l14-16-7 12 5-1-7 4ZM-27-19l17-16-7 10 5-1-6 5Z" fill="#a8cce2" opacity=".43"/>
    </g>
    <path id="glint" d="M0-6 1.1-1 5 0 1 1 0 6-1 1-5 0-1-1Z" fill="#fff2d2"/>
  </defs>
  <rect width="1600" height="480" fill="url(#dusk)"/>
  <path d="M334 156Q667 0 1017 43T1500-126L1402-154Q1131 85 872-18T322 9Z" fill="url(#ribbon)" opacity=".52"/>
  <path d="M630 244C786 0 1097 185 1401-23L1334-145C1088 159 663-138 630 244" fill="url(#ribbon)" opacity=".8"/>
  <path d="M679 238C767 35 1027 168 1306-2L1227-133C1132 107 752-41 679 238" fill="url(#ribbon)" opacity=".82"/>
  <path d="M1051 205Q1253 82 1600 68V-31Q1291 41 1051 205" fill="url(#ribbon)" opacity=".55"/>
  ${repeat(255,()=>dot(1600*random(),random()*282,(.45+random()*1.05).toFixed(1),'#fffbdb',(.24+.76*random()).toFixed(2)))}
  ${[801,917,986,1132,1320,1413,1497,628,733].map((x,i)=>'<use href="#glint" transform="translate('+x+' '+[146,52,111,77,174,110,71,51,90][i]+') scale('+(.55+random()*.48).toFixed(2)+')"/>').join('')}
  <circle cx="1192" cy="166" r="174" fill="url(#moonlit)"/>
  <circle cx="1192" cy="166" r="53" fill="#fff1ca"/>
  <path fill="#fce9be" opacity=".64" d="m1055 216 185-13 78 2-106 6 70 3Zm-189 38 126-12 108 4-40 2-20 6Z"/>
  <path fill="#bc9fad" d="m512 309 171-26 111-73 27 18 62-36 61 63 62-22 68 21 54-29 38 12 96-54 45 48 104-35 63 34 126-12v194H512Z"/>
  <path fill="#ffd4ae" d="m1066 265 62-40 38 12 96-54-24 35 4-12-45 38 4-10-60 24-14-24Z"/>
  <path fill="url(#glacial)" d="m589 338 153-67 109-83 25 26 19-7 38 28 118-109 31 39 13 4 31 45 31 12 55 52 69-52 151-96 37 46 29-7 66 60 42-28 44 14v181H589Z"/>
  <path fill="url(#icewall)" d="m739 273 112-85 25 26 19-7 38 28 118-109 31 39 13 4 31 45 31 12 55 52-79-41-35-38 10 25-51-65-5 20-21 18 12-31-47 76 5-24-21 19-17 34-4-14-91 59 52-57-24-23-24-8-35 42 17-39-46 36 11-18Z"/>
  <path fill="#294b7b" d="m1051 126 30 39 14 4 31 45 31 12 84 78-90-41 16 19-77-71 4 25-36-77-1 23-19 32Z"/>
  <path fill="url(#icewall)" d="m1172 311 109-85 151-96 37 46 29-7 66 60 42-28-30 61-39-29 7 17-49-63-15 19-11-19-6 19-30-49-17 37 4-24-37 53 4-25-48 44 5-26-76 64 14-23Z"/>
  <path fill="#224069" d="m1429 134 1 31-42 102 39-35 11-40 18 61 7-53-6-23Z"/>
  <path fill="#36517c" d="M613 360Q781 262 871 287Q961 306 1055 252Q1099 236 1202 296Q1265 327 1330 267L1600 218V401H613Z"/>
  ${forest(600,1010,202,x=>335+20*Math.sin(x/88)+10*Math.cos(x/36),42,'#223c62')}
  <path fill="#779cc8" d="M628 370Q719 282 883 321T1226 335L1600 260V480H628Z"/>
  ${forest(728,886,106,x=>357-42*Math.cos(x/122),76,'#142e53')}
  <path fill="#b8cde2" d="M640 403Q739 362 829 366T1246 319Q1438 323 1600 287V480H640Z"/>
  <path fill="#5575a4" d="M649 429Q855 342 1081 358T1600 308V480H649Z"/>
  ${[715,773,827,1092,1113,1359,1384,1434,1522,1580].map((x,i)=>tree(x,360,[84,133,115,119,80,180,132,222,263,197][i],'#0e2746')).join('')}
  <g transform="translate(1108 230)">
    <path d="M14 120V69L97 24H183L243 68V120Z" fill="url(#boards)"/>
    <path d="M52 120V60L108 1 168 61V120Z" fill="#703938"/>
    <path d="M59 119V63L107 10 157 63V119Z" fill="url(#boards)"/>
    <path d="M95 119V78H120V119" fill="#462c35"/>
    ${window(99,82,17,21)+window(66,78,19,26)+window(130,78,19,26)+window(177,79,20,25)+window(211,79,19,25)+window(21,80,20,25)}
    <path d="M0 74 56 24H92L52 74ZM156 75 116 24H195L254 74Z" fill="#1b3455"/>
    <path d="M-4 69 53 19H92L52 65ZM156 68 114 19H198L258 67Z" fill="#a3bedc"/>
    <path d="M-2 68 51 20H86M145 20H197L255 68" stroke="#fff1dc" stroke-width="6" stroke-linecap="round" fill="none"/>
    <path d="M28 74 102-6H153L220 62H162L105 5 51 74Z" fill="#3e3040"/>
    <path d="M33 64 102-10H153L218 57H166L105-3Z" fill="#7c9cc4"/>
    <path d="M32 65 104-10H153L218 57M105-10 173 64" fill="none" stroke="#f1e5d9" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M149 13V-26H164V28" fill="#68323a"/><path d="M146-27h22" stroke="#ffe6ca" stroke-width="7"/>
    <path d="M155-34Q133-50 163-66T150-90T116-119" fill="none" stroke="#fff3e1" stroke-width="9" opacity=".37" stroke-linecap="round"/>
    <path d="M21 72V121M51 69V119M161 62V121M236 73V121M19 111H238" stroke="#432e37" stroke-width="4"/>
    <circle cx="107" cy="44" r="16" fill="#ffebbb" stroke="#422634" stroke-width="4"/>
    <path d="M99 39 107 44 112 34" stroke="#57312f" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    ${repeat(19,i=>dot(40+i*7.5,69-Math.min(i,18-i)*7.8,1.85,'#ffe489',1))}
    <circle cx="108" cy="78" r="71" fill="url(#warm)" opacity=".52"/>
    <path d="M-12 116H257" stroke="#f7dcb7" stroke-width="6"/>
  </g>
  <path d="M628 383H1450L1343 402H702Z" fill="#132b49"/>
  <path d="M696 385H1367" stroke="#fef2d3" stroke-width="3"/>
  <path d="M690 396H1390" stroke="#6285af" stroke-width="4"/>
  <g fill="#12253f"><path d="M727 389h606v55l-145-15q-36-54-77-12l-15 23q-26-71-77-27l-21 59q-23-104-91-55l-16 63h-24q-19-101-76-64l-22 64h-42Z"/></g>
  <g id="express">
    ${repeat(3,i=>'<g transform="translate('+(710+122*i)+' 343)"><path d="M-2 36V10Q-2 3 8 3H106Q117 3 117 13V36Z" fill="#c14335"/><path d="M-2 11Q-2 2 9 2H107Q117 2 117 11" fill="#1a304a" stroke="#e8edf1" stroke-width="3"/><path d="M0 30H116" stroke="#ffc36e" stroke-width="2"/>'+repeat(8,k=>'<rect x="'+(6+k*13.5)+'" y="13" width="10" height="12" rx="2" fill="'+(k%3?'#ffdf84':'#ffae61')+'"/>')+'<path d="M4 38H113" stroke="#0b1935" stroke-width="6"/></g>')}
    <path d="M1049 379V350L1079 350Q1092 350 1106 375L1106 379Z" fill="#ce4932"/>
    <path d="M1073 354H1085L1096 366H1073Z" fill="#ffcd72"/>
    <path d="M1103 372L1186 388 1191 371Z" fill="#ffdf91" opacity=".5"/>
    <circle cx="1102" cy="373" r="34" fill="url(#warm)"/><circle cx="1102" cy="373" r="4" fill="#fffdc8"/>
  </g>
  ${[1140,1328].map(x=>'<g transform="translate('+x+' 319)"><path d="M0 42V0" stroke="#201e36" stroke-width="3"/><circle cy="-4" r="27" fill="url(#warm)"/><path d="m-6-10 6-7 6 7Z" fill="#211a2e"/><path d="M-5-9H5L3 1H-3Z" fill="#fff5bc"/></g>').join('')}
  <path d="M652 480Q762 377 968 439T1261 387Q1428 315 1600 362V480Z" fill="#9fbbe1"/>
  <path d="M744 480Q757 420 976 455T1292 390Q1417 365 1600 410V480Z" fill="#43608b"/>
  ${forest(1082,547,58,x=>540-118*Math.sin((x-1110)/308),89,'#182f50')}
  ${[616,746,785,825,860,922,1310,1367,1408,1464,1511,1611].map((x,i)=>tree(x,507,[295,239,202,92,137,72,121,192,142,291,201,383][i],'#091c35')).join('')}
  <path d="M0 454Q496 446 835 475T1372 442L1600 426V480H0Z" fill="#0a1c35"/>
  <rect width="1600" height="480" fill="url(#texture)" opacity=".15"/>
  <rect width="1600" height="480" fill="url(#shadow)"/>
  <g class="flurries">${repeat(160,()=>dot(660+random()*940,82+random()*410,(.5+random()*1.32).toFixed(1),'#faf5e5',(.24+random()*.68).toFixed(2)))}</g>
  </svg>`
}
