// All controls work on an in-memory copy. No account, network or storage is used.
const $=id=>document.getElementById(id)
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const art={
 arrow:'M4 12h16m-7-7 7 7-7 7',
 left:'M20 12H4m7 7-7-7 7-7',
 external:'M6 18 18 6M7 6h11v11',
 down:'M5 12h14M12 5v14',
 power:'M12 2v9M6 5a9 9 0 1 0 12 0',
 reset:'M3 5v6h6M3 11a9 9 0 1 1 2 7',
 book:'M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1ZM12 6v15',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M12 15v2',
 shield:'m12 2 8 3v6q0 7-8 11-8-4-8-11V5ZM8 12l3 3 5-6',
 open:'M3 20V5h7l2 3h9v3M3 20l3-9h16l-3 9Z',
 close:'M5 5l14 14M19 5 5 19',
 cloud:'M7 19a5 5 0 0 1-1-9.9 6.6 6.6 0 0 1 12.9 1.5A4.2 4.2 0 0 1 18 19Z',
 check:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l3 3 5-6',
 pause:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM10 9v6m4-6v6',
 print:'M6 9V3h12v6M6 17H2V9h20v8h-4M6 14h12v7H6ZM18 12h.1',
 code:'M8.5 5 2 12l6.5 7m7-14 6.5 7-6.5 7M14 3l-4 18'
}
function icon(key){
 return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+art[key]+'"/></svg>'
}
for(const node of document.querySelectorAll('[data-icon]'))node.innerHTML=icon(node.dataset.icon)
const palette=['#ffc6a4','#f8da92','#a9e2ce','#c3d2fc','#f3bbd4','#cfdfaf']
const plural=(n,word)=>n+' '+word+(n===1?'':'s')
const who=id=>project.agents.find(a=>a.id===id)
const labelFor=id=>{
 const a=who(id)
 if(!a)return 'Unassigned'
 return a.name+(project.agents.some(b=>b.id!==a.id&&b.name===a.name)?' ('+a.id+')':'')
}
const display=id=>safe(labelFor(id))
let project,custom=false,workspace=true,original=false,result,baseline,selected=0
const model=()=>original?baseline:result
const onTime=r=>project.tasks.length-r.blocked-r.late
const unavailable=a=>!custom&&!workspace&&['nova','orbit'].includes(a.id)
const effective=()=>({...project,agents:project.agents.map(a=>({...a,online:a.online&&!unavailable(a)}))})
function applyProject(data,own){
 const validated=plan(data)
 project=structuredClone(data)
 custom=own
 original=false
 workspace=true
 $('service').hidden=own
 $('read').hidden=own
 $('booklet').hidden=own
 $('scheduleTitle').textContent=own?'Schedule':'Print schedule'
 $('edition').textContent=own?project.title:'First Snow   /   Issue 01'
 $('deadline').replaceChildren(...[...new Set([30,40,45,60,project.deadline])].sort((a,b)=>a-b).map(n=>new Option(n+' min',n)))
 $('deadline').value=String(project.deadline)
 $('status').textContent=''
 update(validated)
}
function update(validated){
 const input=effective()
 result=validated??plan(input)
 baseline=planOriginal(input)
 original=false
 renderHero(input.agents)
 $('service').textContent=workspace?'Photo workspace on':'Workspace off'
 $('service').setAttribute('aria-checked',String(workspace))
 $('serviceNote').hidden=workspace
 const roster=$('roster')
 roster.style.gridTemplateColumns=project.agents.length===4?'':'repeat(auto-fit,minmax(min(210px,100%),1fr))'
 roster.innerHTML=input.agents.map((a,i)=>{
   const locked=unavailable(a)
   const status=locked?'No access':a.online?a.minutes+' min left':'Offline'
   return '<button role="switch" aria-checked="'+a.online+'" aria-label="'+display(a.id)+' online, '+status+'" class="person '+(a.online?'':'off')+'" '+(locked?'disabled':'')+'><span class="identity">'+avatar(i,!a.online)+'<span><strong>'+display(a.id)+'</strong><small>'+status+'</small></span></span><span class="toggle"></span></button>'
 }).join('')
 ;[...roster.children].forEach((el,i)=>{
   el.onclick=()=>{
     const a=project.agents[i]
     a.online=!a.online
     update()
     roster.children[i].focus({preventScroll:true})
   }
 })
 schedule()
}
function renderHero(agents){
 const down=agents.filter(p=>!p.online)
 const {blocked,late,moved,finish}=result
 const slack=project.deadline-finish
 const firstDown=!agents[0].online
 const recover=down.length||!workspace
 let headline=custom?'Plan the <em>handoff.</em>':project.deadline+' minutes <em>to print.</em>'
 let intro=custom?'Switch an agent off to see who can take over. Your project stays on this device.':'Comet, your AI photo editor, is nearly out of quota. Can the rest of the team finish the zine in time?'
 let action=recover?'Restore the team':'Take '+safe(agents[0].name)+' offline'
 let role=recover?'reset':'power'
 if(blocked){
   const privateHold=project.tasks.some((t,i)=>t.private&&result.rows[i].state==='blocked')
   headline=!workspace?'Workspace <em>offline.</em>':privateHold?'Privacy <em>comes first.</em>':'Work <em>on hold.</em>'
   intro=!workspace?'Nova and Orbit can’t reach the photos. Snowshift pauses their work until access returns.':privateHold&&!custom?'Only Ember can check the releases. The print export waits, even with other agents online.':plural(blocked,'task')+' on hold. Select a paused step to see what it needs.'
 }else if(late){
   headline=(-slack)+' '+(slack===-1?'minute':'minutes')+' <em>over.</em>'
   intro='This plan takes '+finish+' minutes. Try a later deadline or bring a teammate back online.'
 }else if(moved){
   headline=slack===0?'Right <em>on time.</em>':plural(slack,'minute')+' <em>to spare.</em>'
   intro=!custom&&firstDown&&moved===2?'Nova picks the photos. Orbit takes the layout. The private release check stays with Ember.':'Snowshift found '+plural(moved,'handoff')+' and kept the private steps with their owners.'
   action='Review '+plural(moved,'handoff')
   role='arrow'
 }else if(down.length){
   headline='Still <em>on time.</em>'
   intro='Every step can stay with its original owner. The plan still fits the available time.'
 }
 document.querySelector('.night').classList.toggle('handoff',!custom&&firstDown&&!blocked&&!late)
 $('headline').innerHTML=headline
 $('dek').textContent=intro
 $('outage').innerHTML=icon(role)+action
 $('outage').onclick=()=>{
   if(role==='arrow')return review()
   if(recover){workspace=true;project.agents.forEach(a=>a.online=true)}
   else project.agents[0].online=false
   update()
 }
 $('read').innerHTML=icon('book')+(firstDown&&!blocked&&!late?'Read First Snow':'Preview zine')
}
function schedule(){
 const r=model(), count=project.tasks.length
 const paused=r.rows.findIndex(t=>t.state==='blocked')
 selected=Math.max(0,paused>=0?paused:r.rows.findIndex(t=>t.state==='moved'))
 $('before').setAttribute('aria-pressed',original)
 $('after').setAttribute('aria-pressed',!original)
 $('counts').textContent=onTime(r)+' of '+count+' on time'
 $('counts').className=r.blocked||r.late?'warn':''
 const scale=Math.max(4,4*Math.ceil(Math.max(project.deadline,r.finish)/4))
 const rule=project.deadline<r.finish?'<span class="limit" style="left:'+100*project.deadline/scale+'%"></span>':''
 $('schedule').innerHTML='<div class="marks"><span>Task / owner</span><div class="ticks">'+[0,1,2,3,4].map(i=>'<span>'+i*scale/4+'m</span>').join('')+'</div></div>'+r.rows.map((row,i)=>{
   const task=project.tasks[i], width=task.minutes/scale*100
   const moved=row.state==='moved',late=row.end>project.deadline
   const tone=palette[project.agents.findIndex(a=>a.id===row.owner)]
   const owner=moved?display(task.owner)+icon('arrow')+'<span class="new">'+display(row.owner)+'</span>':display(row.owner??task.owner)
   const bar=row.owner?'<span class="block '+row.state+(late?' late':'')+'" style="left:'+row.start/scale*100+'%;width:'+width+'%;--tone:'+tone+'">'+(width>=12?task.minutes+'m':'')+'</span>':'<span class="held">Paused</span>'
   const timing=row.owner?row.start+' to '+row.end+' minutes'+(late?', late':''):'paused'
   const aria=safe(task.title)+', '+(moved?display(task.owner)+' to ':'')+display(row.owner??task.owner)+(task.private?', private':'')+', '+timing
   return '<button class="task '+(selected===i?'chosen':'')+'" aria-label="'+aria+'" aria-pressed="'+(selected===i)+'"><span class="title">'+safe(task.title)+'<small>'+owner+(task.private?icon('lock')+'Private':'')+'</small></span><span class="lane">'+bar+rule+'</span></button>'
 }).join('')
 const tasks=[...$('schedule').querySelectorAll('.task')]
 tasks.forEach((el,i)=>el.onclick=()=>{
   selected=i
   tasks.forEach((c,k)=>{c.classList.toggle('chosen',k===i);c.setAttribute('aria-pressed',k===i)})
   detail()
 })
 detail()
 verdict()
}
function detail(){
 const t=project.tasks[selected],r=model().rows[selected]
 let reason=r.reason
 if(original){
   reason=r.owner?'Original assignment kept.':!who(t.owner).online?labelFor(t.owner)+' is offline.':t.after.some(id=>!baseline.rows.find(x=>x.id===id).owner)?'An earlier step is paused.':'The original owner cannot cover this step.'
   if(unavailable(who(t.owner)))reason='The photo workspace is unavailable.'
 }
 $('details').innerHTML='<strong>'+(r.owner?r.start+'–'+r.end+' min · ':'')+safe(reason)+'</strong><p>'+(t.private?'Private checkpoint hidden. Only its owner can continue.':'Last checkpoint · '+safe(t.checkpoint))+'</p>'
}
function verdict(){
 const r=model(), good=!r.blocked&&!r.late, slack=project.deadline-r.finish
 const count=project.tasks.length, gain=onTime(result)-onTime(baseline)
 const flag=r.blocked?'Work paused':r.late?'Past deadline':'On schedule'
 const metric=r.blocked?r.blocked+' of '+count+' paused':r.finish+' min'
 let copy=r.blocked?'Select a paused step to see why it’s waiting.':r.late?plural(-slack,'minute')+' past the deadline. Late steps have an orange outline.':slack?plural(slack,'minute')+' left before '+(custom?'the deadline.':'the press starts.'):'Exactly on deadline.'
 if(original&&gain)copy='Only '+onTime(baseline)+' of '+count+' steps finish on time with the original team. Snowshift can cover '+gain+' more.'
 else if(!original&&gain)copy='Original owners alone could finish '+onTime(baseline)+' of '+count+' steps on time. Snowshift brings '+gain+' more in on time.'
 const number=original?0:result.moved
 $('verdict').innerHTML='<div class="label outcome '+(good?'':'warn')+'">'+icon(good?'check':'pause')+flag+'</div><div class="number">'+metric+'</div><p>'+copy+'</p><div class="stats"><span><strong>'+onTime(r)+' / '+count+'</strong>On time</span><span><strong>'+number+'</strong>Handoffs</span><span><strong>'+(r.blocked?'—':slack+' min')+'</strong>To spare</span></div>'
 $('review').innerHTML=(original?'See Snowshift plan':number?'Review '+plural(number,'handoff'):'Review plan')+icon('arrow')
 $('review').onclick=original?()=>compare(false):review
}
function compare(before){
 original=before
 schedule()
}
function saveAs(data,filename){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 a.download=filename
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function dialog(title,content,zine=false){
 $('modal').classList.toggle('zine',zine)
 $('dialogTitle').textContent=title
 $('content').innerHTML=content
 $('controls').replaceChildren()
 $('modal').showModal()
 $('modal').scrollTop=0
}
function action(caption,callback,kind='dark'){
 const el=document.createElement('button')
 el.className=kind
 el.innerHTML=caption
 el.onclick=callback
 $('controls').append(el)
}
function review(){
 const moves=result.rows.filter(r=>r.state==='moved').map(r=>({
   id:r.id,task:r.title,from:labelFor(r.previous),fromId:r.previous,to:labelFor(r.owner),toId:r.owner,
   window:[r.start,r.end],checkpoint:r.checkpoint
 }))
 const entries=moves.map(m=>'<div class="entry">'+(!custom?'<span class="vignette" aria-hidden="true">'+winterPrint(m.id==='select'?0:m.id==='spreads'?3:6,'packet'+m.id)+'</span>':'')+'<strong>'+safe(m.task)+'</strong><div class="row">'+safe(m.from)+icon('arrow')+safe(m.to)+'<small>· '+m.window.join('–')+' min</small></div>'+safe(m.checkpoint)+'</div>').join('')
 const fallback=result.blocked?'Some steps are waiting. Choose a paused task to see which skill, person or prerequisite is missing.':'All planned tasks can stay with their original owners.'
 const outcome=onTime(result)+' of '+project.tasks.length+' on time · '+result.blocked+' paused · '+result.late+' late'
 const saved=result.saved?'<p>These changes bring '+result.saved+' minutes of work back on time across the team, including steps they unblock. Some steps run in parallel.</p>':''
 dialog(moves.length?'Review '+plural(moves.length,'handoff'):'Review plan','<p>'+outcome+'</p>'+(entries||'<p>'+fallback+'</p>')+saved+'<p>Private steps stay out of handoff files. Nothing is sent.</p>')
 if(moves.length)action('Save handoffs',()=>saveAs({mode:'preview',handoffs:moves},'snowshift-handoffs.json'),'light')
 if(!custom&&!result.blocked&&!result.late)action(icon('book')+'Read First Snow',openZine)
 else action('Back to plan',()=>$('modal').close())
}
$('receipt').onclick=()=>{
 dialog('Inside the Sprite run','<p class="label">26 December 2026 · Fly.io Hack-mas</p><p>With Comet offline, a private Fly.io Sprite used a Custom API connector to check a synthetic photo service. A successful response allowed Nova and Orbit to take over.</p><div class="entry"><strong>3 agents available · 5 steps scheduled</strong><br>2 handoffs · 0 blocked · 38 minutes to finish</div><p>That’s the project timeline, not how long the code took to run. The Sprite was stopped after the check. This page runs the planner locally.</p><p>Replay a successful check or simulate a failure. When the service is down, the backups must wait. Only Ember can continue.</p>')
 action('Simulate failure',()=>replay(false),'light')
 action('Replay the run',()=>replay(true))
}
function replay(ok){
 $('modal').close()
 const input=structuredClone(sample)
 input.agents[0].online=false
 applyProject(input,false)
 if(!ok){workspace=false;update()}
 window.scrollTo({top:0})
}
$('guide').onclick=()=>{
 dialog('How Snowshift works','<p><strong>1. Take Comet offline.</strong> The photo editor hits a quota limit. Snowshift checks skills, remaining minutes and which steps depend on others. Each switch changes the plan.</p><p><strong>2. Compare the schedules.</strong> Select Original owners to see where work stalls. With Snowshift shows who can resume from each checkpoint. Click any step for the reason.</p><p><strong>3. Try the limits.</strong> Turn off Ember to test privacy, switch off the photo workspace to test access, or shorten the deadline. Reset brings the sample back.</p><p><strong>Try a project of your own.</strong> Edit the example JSON and open it here. Use at most six agents and six tasks. Keep sensitive details out of the file. The private flag restricts assignment and export. It doesn’t encrypt the file.</p>')
 action('Save example JSON',()=>saveAs(sample,'snowshift-example.json'),'light')
 action('Open a project',()=>{$('modal').close();$('file').click()})
}
// The reader shows a full spread on large screens and one print at a time on phones.
const compact=matchMedia('(max-width:580px)')
let leaf=0
const bookOpen=()=>$('modal').open&&$('modal').classList.contains('zine')
function page(i,source){
 const number=String(i+1).padStart(2,'0')
 const imprint=source==='paper'?'<div class="imprint"><strong>First Snow</strong><span>SNOWSHIFT &nbsp; / &nbsp; WINTER 2026</span></div>':''
 return '<figure class="leaf">'+imprint+winterPrint(i,source)+'<figcaption class="fig"><b>'+printTitles[i]+'</b><span>'+number+' / 08</span></figcaption></figure>'
}
function openZine(){
 leaf=0
 dialog('First Snow','',true)
 $('controls').innerHTML='<button class="light" id="ink">'+icon('print')+'Print zine</button><div class="row"><button class="turn" id="prev" aria-label="Previous page">'+icon('left')+'</button><span class="foliofoot" id="index" aria-live="polite"></span><button class="turn" id="next" aria-label="Next page">'+icon('arrow')+'</button></div>'
 $('prev').onclick=()=>turn(-1)
 $('next').onclick=()=>turn(1)
 $('ink').onclick=()=>{
   printEdition()
   window.print()
 }
 turn(0)
}
function printEdition(){
 $('print').innerHTML=printTitles.map((_,i)=>page(i,'paper')).join('')
}
function turn(direction){
 if(!bookOpen())return
 const step=compact.matches?1:2
 leaf=Math.max(0,Math.min(8-step,step*(Math.floor(leaf/step)+direction)))
 $('content').innerHTML='<div class="spread">'+page(leaf,'book')+(step===2?page(leaf+1,'book'):'')+'</div>'
 $('index').textContent=(step===1?'Page ':'Spread ')+(leaf/step+1)+' / '+8/step
 const focused=document.activeElement
 $('prev').disabled=leaf===0
 $('next').disabled=leaf+step===8
 if(focused===$('next')&&$('next').disabled)$('prev').focus({preventScroll:true})
 if(focused===$('prev')&&$('prev').disabled)$('next').focus({preventScroll:true})
}
let startTouch
$('content').addEventListener('touchstart',e=>{startTouch=e.touches.length===1?e.touches[0]:null},{passive:true})
$('content').addEventListener('touchend',e=>{
 if(!startTouch||!bookOpen())return
 const dx=e.changedTouches[0].clientX-startTouch.clientX,dy=e.changedTouches[0].clientY-startTouch.clientY
 startTouch=null
 if(Math.abs(dx)>44&&Math.abs(dx)>1.5*Math.abs(dy))turn(dx<0?1:-1)
},{passive:true})
compact.addEventListener('change',()=>turn(0))
$('modal').addEventListener('keydown',e=>{
 if(bookOpen()&&['ArrowLeft','ArrowRight'].includes(e.key)){
   e.preventDefault()
   turn(e.key==='ArrowRight'?1:-1)
 }
})
$('modal').onclose=()=>{if(!$('modal').open)$('content').replaceChildren()}
window.addEventListener('afterprint',()=>$('print').replaceChildren())
$('close').onclick=()=>$('modal').close()
document.querySelector('.coverart').innerHTML=winterPrint(0,'cover')
$('cover').onclick=$('read').onclick=openZine
$('reset').onclick=()=>applyProject(sample,false)
$('service').onclick=()=>{workspace=!workspace;update()}
$('deadline').onchange=e=>{project.deadline=Number(e.target.value);update()}
$('before').onclick=()=>compare(true)
$('after').onclick=()=>compare(false)
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 try{
   if(file.size>32768)throw Error()
   applyProject(JSON.parse(await file.text()),true)
   window.scrollTo({top:0})
 }catch{
   $('status').textContent='Could not open this project. Check the example in How it works. Maximum size is 32 KB.'
 }
 e.target.value=''
}
applyProject(sample,false)
