// Inline our own artwork and planner into a portable, fully offline HTML file.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
let seed=1729
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const trees=(n,y,color,h)=>series(n,i=>{
 const x=500+i*730/n,level=y+20*Math.cos(x/90),s=Math.round(h*(rand()+.2))
 return '<use href="#pine" fill="'+color+'" transform="translate('+x.toFixed(1)+' '+level.toFixed(1)+') scale('+(s/100).toFixed(2)+')"/>'
})
const art=`<svg aria-hidden="true" viewBox="0 0 1200 280" preserveAspectRatio="xMaxYMax slice" xmlns="http://www.w3.org/2000/svg">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#10283e"/><stop offset=".56" stop-color="#418286"/><stop offset=".79" stop-color="#ffb77d"/><stop offset="1" stop-color="#97bdc2"/></linearGradient>
<radialGradient id="halo"><stop stop-color="#ffcd89" stop-opacity=".83"/><stop offset="1" stop-color="#ffc689" stop-opacity="0"/></radialGradient>
<linearGradient id="snow" x2="0" y2="1"><stop stop-color="#e4eee0"/><stop offset="1" stop-color="#8cb8bf"/></linearGradient>
<path id="pine" d="M-1 2V-22H-20L-9-43H-17L-7-64H-12L0-100L12-64H7L17-43H9L20-22H1V2Z"/>
</defs>
<rect width="1200" height="280" fill="url(#sky)"/>
<path d="M415 99 Q664 -5 843 30 T1187 -20 L1157 -10 Q997 93 851 59 T415 114" fill="#80f1c4" opacity=".13"/>
<path d="M430 63 Q674 -4 831 42 T1200 -9 Q1034 126 837 56 T440 83" fill="#79d6ab" opacity=".18"/>
<circle cx="958" cy="93" r="150" fill="url(#halo)"/><circle cx="958" cy="93" r="47" fill="#ffdfaa"/>
${series(86,()=>'<circle cx="'+Math.floor(510+rand()*690)+'" cy="'+Math.floor(rand()*145)+'" r="'+(.45+rand()*1.2).toFixed(2)+'" fill="#f1f3de" opacity="'+(.4+rand()*.6).toFixed(1)+'"/>')}
<path fill="#709ba1" d="M530 216 L660 112 678 122 735 87 756 116 818 95 902 136 963 110 986 119 1075 66 1210 122V280H530Z"/>
<path fill="#dce1ce" d="M674 127 L735 87 756 116 735 103 723 113 721 105ZM970 128L1075 66 1180 111 1113 93 1110 101 1075 78 1063 101 1057 94Z"/>
<path fill="#2a5264" d="M520 232 L694 96 717 111 755 70 893 183 938 160 1005 184 1126 90 1210 144V280H520Z"/>
<path fill="#aec9cd" d="M606 167L694 96 717 111 755 70 893 183 809 131 798 143 759 94 767 131 748 112 718 153 689 109 676 133 658 132ZM1050 149L1126 90 1210 144 1160 129 1125 102 1120 125 1111 118Z"/>
<path fill="#396b72" d="M470 245 Q618 125 791 178T1104 162L1200 136V280H470Z"/>
${trees(90,199,'#27535b',49)}
<path d="M486 234 Q624 162 798 205T1200 165V280H486Z" fill="#aac9c5"/>
${trees(56,237,'#183e46',83)}
<path d="M400 280 Q530 225 765 231 T1060 195 Q1140 173 1210 225V280Z" fill="url(#snow)"/>
<g transform="translate(862,105)">
<path d="M10 114H108L60 37Z" fill="#8f4e36"/><path d="M60 37L117 37 169 104 108 114Z" fill="#2d4955"/><path d="M17 114H106L60 49Z" fill="#c2734b"/>
<path d="M25 112L60 59L94 112Z" fill="#522f2d"/><path d="M38 105L60 71L82 105Z" fill="#ffd782"/>
<path stroke="#7d3926" stroke-width="3" d="M60 68V108M36 93H84"/>
<path d="M90 46V16H103V46" fill="#8e5241"/><path d="M85 16h21" stroke="#e4efeb" stroke-width="6"/>
<path fill="#f1eee0" d="M-2 113L57 29H120L177 105 109 112 60 46 9 114Z"/><path fill="#9cbfc4" d="M71 38H117L168 104 113 109Z"/>
<path d="M99 8C71 1 114 -8 93 -17S52 -18 67 -38" fill="none" stroke="#fffbd9" stroke-width="5" opacity=".4" stroke-linecap="round"/>
<circle cx="60" cy="96" r="60" fill="url(#halo)" opacity=".64"/>
${series(13,i=>'<circle cx="'+(8+i*8.6)+'" cy="'+(105-Math.min(i,12-i)*11.3)+'" r="2.2" fill="'+(i%2?'#ffe6a1':'#ff9565')+'"/>')}
</g>
<path d="M1005 196L1020 96L1035 196M1011 156H1030L1015 131H1025M1009 176L1030 156M1011 156L1032 176" fill="none" stroke="#2d434a" stroke-width="3"/>
<circle cx="1020" cy="96" r="6" fill="#ff925e"/>
<path d="M1008 84Q996 95 1008 108M1032 84Q1044 95 1032 108M1001 77Q983 95 1001 114M1039 77Q1057 95 1039 114" fill="none" stroke="#ffefd3" stroke-linecap="round" stroke-width="2"/>
<path d="M930 212Q940 224 888 242T926 280H857Q789 256 865 239T918 212" fill="#f8f1dd" opacity=".84"/>
<path d="M887 280Q1031 190 1200 219V280Z" fill="#69a0ab"/>
<path d="M931 280Q1036 216 1200 237V280Z" fill="#295467"/>
${[600,650,752,780,830,1072,1094,1149,1188].map((x,i)=>'<use href="#pine" fill="#112f3c" transform="translate('+x+' '+(266+i%3*18)+') scale('+(i>5?1.1+(i-5)*.28:1.6-(i%5)*.25)+')"/>').join('')}
${series(50,()=>'<circle cx="'+Math.floor(560+rand()*640)+'" cy="'+Math.floor(140+rand()*138)+'" r="'+(rand()*1.8).toFixed(1)+'" fill="#f1f5ed" opacity=".72"/>')}
</svg>`
const demo=read('demo.template.html').replace('<!--SCENE-->',()=>art).replace('// ENGINE',()=>read('engine.mjs')).replace('// UI',()=>read('ui.mjs'))
writeFileSync(new URL('Snowshift.html',import.meta.url),demo)
mkdirSync(new URL('docs/',import.meta.url),{recursive:true})
writeFileSync(new URL('docs/index.html',import.meta.url),demo)
writeFileSync(new URL('docs/.nojekyll',import.meta.url),'')
console.log('Offline demo built.')
