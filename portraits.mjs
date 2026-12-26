// A small enamel robot for each seat. All shapes are local to one portrait.
export function avatar(i,off){
  const k=i%6
  const [sky,light,coat,shade,led]=[
    ['#ffd5b6','#ff9b68','#e95134','#a3302a','#ffe49f'],
    ['#ffebbb','#ffdc62','#f6a528','#aa5927','#fff2b6'],
    ['#c0efdd','#87eed0','#24af8d','#116b68','#80ffdf'],
    ['#d0dfff','#9dc6ff','#5578cf','#33498c','#a7e9ff'],
    ['#f7d5e6','#ffb4ce','#db628b','#973a66','#ffbed9'],
    ['#dceacb','#c2d992','#7b9f69','#42654d','#d4ffa3']
  ][k]
  const ink='#273d4c',ivory='#fffbee'
  const edge=(s,w)=>s?' stroke="'+s+'" stroke-width="'+w+'"':''
  const path=(d,f,s,w=1.7)=>'<path d="'+d+'" fill="'+f+'"'+edge(s,w)+'/>'
  const line=(d,s,w)=>path(d,'none',s,w)
  const dot=(x,y,r,f,s,w=1.7)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"'+edge(s,w)+'/>'
  const box=(x,y,b,h,r,f,s,w=1.7)=>'<rect x="'+x+'" y="'+y+'" width="'+b+'" height="'+h+'" rx="'+r+'" fill="'+f+'"'+edge(s,w)+'/>'
  const both=draw=>[-1,1].map(sign=>draw(sign)).join('')
  let back='',front=''
  if(k===0){
    // Comet's lopsided stocking cap and ribbed cuff.
    front=path('M18 29Q18 13 36 10Q48 7 60 15L58 21L53 19Q60 23 60 28Z',coat,shade)+
      path('M22 24Q26 13 40 13Q31 15 30 24Z',light)+
      line('M39 23Q39 17 43 14M49 23L47 16',shade,1.5)+
      dot(60,15,7.5,ivory,shade)+dot(58,13,4,'#fff')+
      path('M17 23Q34 19 60 23Q64 24 63 31L61 33Q39 29 17 33Q13 32 15 26Z',ivory,shade)+
      line('M21 26L21 30M27 25L27 29M34 24L34 28M41 24L41 28M48 24L48 28M55 25L55 29','#e9c698',1.8)
  }else if(k===1){
    // Ember's quilted ear warmers.
    const arch='M12 41C9 3 71 3 68 41'
    back=line(arch,shade,7)+line(arch,coat,3.5)+line('M19 22Q26 14 37 14',light,2)
    front=both(s=>dot(40+s*26,43,9.5,'#fff4cd',shade)+
      dot(40+s*27,43,7,coat)+dot(40+s*27,41,5.4,light)+
      line('M'+(40+s*27)+' 39v5m-2.5-2.5h5',ivory,1.8))
  }else if(k===2){
    // Nova's twin signal lights.
    back=both(s=>line('M'+(40+s*6)+' 27l'+s*9+' -13',shade,3.5)+
      dot(40+s*15,14,5.6,coat,shade)+dot(39+s*15,12.6,2.5,light)+
      box(36+s*24,36,8,14,4,coat,shade))
    front=box(31,20,18,6,3,coat,shade)+line('M35 23h8',light,2)
  }else if(k===3){
    // Orbit's space-blue cans and boom mic.
    const band='M12 41C9 2 71 2 68 41'
    back=line(band,ink,8)+line(band,coat,5)+line('M17 23Q26 11 44 13',light,2)
    front=both(s=>box(34+s*25,31,12,25,5,shade,ink)+
      box(35+s*27,33,10,20,5,coat,ink)+
      line('M'+(40+s*27)+' 37v8',light,3))+
      line('M67 51Q66 62 50 60',ink,3)+box(44,57,10,6,3,ink)+line('M47 59h4',light,1.6)
  }else if(k===4){
    // A berry-pink beret and a little flower pin.
    front=path('M16 31C6 20 24 13 37 14L38 10Q41 8 43 11L42 14C65 16 71 27 60 32Z',coat,shade)+
      path('M18 25Q19 17 36 17Q24 19 24 25Z',light)+
      path('M17 28Q39 24 61 28L61 33Q40 30 17 33Z',shade)+
      line('M21 30Q34 27 47 29',light,1.6)+
      path('M57 20C65 14 68 25 63 26C67 33 58 36 56 30C51 35 46 27 51 24C45 18 55 15 57 20Z',ivory,shade,1.3)+dot(56.5,25,3,'#ffb948')
  }else{
    // A sage aviator cap with ski goggles lifted onto the forehead.
    back=both(s=>box(34+s*24,30,12,27,6,coat,shade))
    front=path('M15 31Q16 13 40 13Q62 13 65 31Z',coat,shade)+
      line('M16 27H64',shade,5)+both(s=>box(30+s*11,18,20,14,6,ink,shade,2.5)+
        box(32+s*11,20,16,10,4,'#588b87')+line('M'+(35+s*11)+' 27l4-5m1 5 3-4',ivory,1.5))
  }
  const eyes=both(s=>{
    const x=40+s*9
    if(off)return line('M'+(x-3.6)+' 44h7.2','#a9c0c3',2.5)
    return box(x-4.5,36,9,14,4.5,'#385465')+box(x-3,37,6,11,3,led)+dot(x-.7,39.5,1.7,'#fff')
  })
  return '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="portrait" viewBox="0 0 80 80" stroke-linecap="round" stroke-linejoin="round">'+
    dot(40,40,39.5,sky)+dot(12,26,2,ivory)+dot(64,62,1.8,ivory)+dot(19,64,1.3,ivory)+
    '<ellipse cx="40" cy="69" rx="19" ry="5" fill="'+shade+'" opacity=".16"/>'+
    back+
    path('M24 59Q40 54 56 59L59 68Q43 76 23 69Z',coat,shade)+
    path('M27 61L24 69L33 72L36 62Z',light,shade)+
    path('M19 57Q41 63 60 56Q66 65 54 66Q36 70 20 64Q17 62 19 57Z',coat,shade)+
    line('M23 61Q36 65 48 63',light,2.6)+
    box(16,23,48,38,16,'#cbc9bd',ink,2)+box(17.2,24,45.6,34.5,15,ivory)+
    box(20,31,40,24,11,ink)+box(21.5,32.5,37,20.5,10,'#142c3d')+
    path('M23 40Q24 33 33 33H48L43 36Q28 35 23 40Z','#365768')+
    both(s=>line('M'+(38+s*15)+' 48h3','#ff9f8f',2.2))+
    eyes+(off?'':line('M38 47q2 2 4 0',ivory,1.4))+front+'</svg>'
}
