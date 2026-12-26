// Inlined after the planner for the offline single-file demo.
const $=id=>document.getElementById(id)
const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const palette=['#ffcb9d','#ffd98b','#a7e4cd','#c4d6fa','#eabddd','#c7deb1']
function avatar(i,off){
 const top=[
 '<path d="M20 22Q17 3 38 8L52 21" fill="#dd683e"/><circle cx="39" cy="8" r="5" fill="#fffbdd"/><path d="M14 22H53" stroke="#feefdd" stroke-width="7"/>',
 '<path d="M11 31V24Q30 1 53 24V34" stroke="#284d55" stroke-width="5" fill="none"/><path d="M8 32V42M56 32V42" stroke="#ea9247" stroke-width="9"/>',
 '<path d="M29 19L19 10M36 19L46 10" stroke="#224050" stroke-width="3"/><circle cx="18" cy="9" r="4" fill="#157566"/><circle cx="46" cy="9" r="4" fill="#157566"/>',
 '<circle cx="34" cy="13" r="6" fill="#4565aa"/><path d="M13 22Q32 0 51 22" fill="#4a69a3"/><path d="M12 22H52" stroke="#f0f6fd" stroke-width="6"/>'
 ][i%4]
 return '<svg aria-hidden="true" class="portrait" viewBox="0 0 64 64"><rect width="64" height="64" rx="19" fill="'+palette[i]+'"/><rect x="10" y="17" width="44" height="36" rx="15" fill="#fffdf3"/><rect x="15" y="25" width="34" height="22" rx="10" fill="#1c3d49"/><path d="'+(off?'M22 37h6M36 37h6':'M25 33v6M39 33v6')+'" stroke="#fffcda" stroke-width="3.5" stroke-linecap="round"/>'+top+'</svg>'
}
let project=structuredClone(sample),result,selected=0,custom=false
const person=id=>project.agents.find(a=>a.id===id)
const name=id=>safe(person(id)?.name??'Waiting')
const color=id=>palette[project.agents.findIndex(a=>a.id===id)]
function render(){
 result=plan(project)
 const a=project.agents, down=a.filter(p=>!p.online), f=result.finish
 const {blocked:b,late:l,moved:m}=result, free=project.deadline-f
 const count=project.tasks.length
 $('headline').textContent=b?'A task needs its owner.':l?'The deadline is tight.':m?'The handoff is ready.':down.length?'Still on schedule.':'What if your AI clocks out?'
 $('dek').textContent=b?b+' of '+count+' tasks paused. Restore a missing skill or bring the original owner back online.':m?m+' task'+(m===1?' has':'s have')+' a new owner. Each backup gets the last checkpoint. Private work stays with its owner.':custom?'Test a handoff by switching an agent off. Your file stays on this device.':'The zine goes to print in '+project.deadline+' minutes. Simulate a quota limit and see who can finish the work.'
 $('outage').textContent=down.length?'Restore the team':'Take '+a[0].name+' offline'
 $('roster').style.gridTemplateColumns=a.length===4?'':'repeat(auto-fit,minmax(min(190px,100%),1fr))'
 $('roster').innerHTML=a.map((p,i)=>'<button role="switch" aria-checked="'+p.online+'" aria-label="'+safe(p.name)+' online" class="person '+(p.online?'':'off')+'"><span class="row"><span class="identity">'+avatar(i,!p.online)+'<span><strong>'+safe(p.name)+'</strong><small>'+(p.online?p.minutes+' min left':'Offline')+'</small></span></span><span class="switch"></span></span></button>').join('')
 ;[...$('roster').children].forEach((el,i)=>el.onclick=()=>{a[i].online=!a[i].online;choose();render();$('roster').children[i].focus({preventScroll:true})})
 const scale=Math.max(4,4*Math.ceil(Math.max(project.deadline,f||0)/4))
 $('schedule').innerHTML='<div class="marks"><span>Task / owner</span><div class="ticks">'+[0,1,2,3,4].map(i=>'<span>'+i*scale/4+'m</span>').join('')+'</div></div>'+result.rows.map((r,i)=>{
  const t=project.tasks[i],delta=t.minutes/scale*100
  return '<button aria-pressed="'+(i===selected)+'" class="task '+(i===selected?'chosen':'')+'"><span class="title">'+safe(r.title)+'<small>'+(r.state==='moved'?name(r.previous)+' → ':'')+name(r.owner)+(t.private?' · Private':'')+'</small></span><span class="lane">'+(r.owner?'<span class="bar '+r.state+(r.end>project.deadline?' late':'')+'" style="left:'+r.start/scale*100+'%;width:'+delta+'%;background:'+color(r.owner)+'">'+(delta>=12?t.minutes+'m':'')+'</span>':'<span class="bar held">Paused</span>')+'</span></button>'
 }).join('')
 const children=[...$('schedule').children].slice(1)
 children.forEach((el,i)=>el.onclick=()=>{selected=i;children.forEach((c,k)=>{c.classList.toggle('chosen',k===i);c.setAttribute('aria-pressed',k===i)});detail()})
 detail()
 $('metric').textContent=b?'Tasks paused':l?'Finish past deadline':'Ready for review in'
 $('finish').textContent=b?b+' / '+count:f+' min'
 $('verdict').textContent=b?'The project cannot finish until all required steps are covered.':free>0?'That leaves '+free+' minutes before the deadline.':free===0?'No buffer remains.':'The schedule runs '+(-free)+' minutes over.'
 $('recovery').textContent=result.saved+' minutes back on schedule'
 $('review').textContent='See handoffs ('+m+')'
 $('brief').textContent=m?'Review '+m+' handoff'+(m===1?'':'s')+' →':'Review plan →'
 $('deadline').value=String(project.deadline)
}
function choose(){const r=plan(project).rows;selected=Math.max(0,r.findIndex(t=>t.state==='blocked')<0?r.findIndex(t=>t.state==='moved'):r.findIndex(t=>t.state==='blocked'))}
function detail(){
 const t=project.tasks[selected],r=result.rows[selected]
 $('details').innerHTML='<b>'+(r.owner?r.start+'–'+r.end+' min · ':'')+safe(r.reason)+'</b><p>'+(t.private?'Private checkpoint hidden. Only the original owner can continue.':'Last checkpoint · '+safe(r.checkpoint))+'</p>'
}
function saveAs(data,filename){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function modal(title,html,label,action){
 $('dialogTitle').textContent=title;$('reviewRows').innerHTML=html;$('actions').replaceChildren()
 if(action){const button=document.createElement('button');button.className='btn primary';button.textContent=label;button.onclick=action;$('actions').appendChild(button)}
 $('modal').showModal()
}
function review(){
 const moves=result.rows.filter(r=>r.state==='moved').map(r=>({task:r.title,from:person(r.previous).name,to:person(r.owner).name,window:[r.start,r.end],checkpoint:r.checkpoint}))
 const html=moves.map(m=>'<p class="step"><b>'+safe(m.task)+'</b><br>'+safe(m.from)+' → '+safe(m.to)+' · '+m.window.join('–')+' min<br>'+safe(m.checkpoint)+'</p>').join('')||'<p>No tasks can or need to move right now. Select a task in the schedule for its reason.</p>'
 modal('Review handoffs',html+'<p>'+result.blocked+' paused · '+result.late+' late. Private steps stay out of the export. No work is sent or executed.</p>','Save handoff file',moves.length?()=>saveAs({mode:'preview',handoffs:moves},'snowshift-handoffs.json'):null)
}
$('close').onclick=()=>$('modal').close()
$('receipt').onclick=()=>modal('The Sprite run','<p>December 26, 2026 · Hack-mas</p><p>We ran the planner on a private Fly.io Sprite. Before handing work to the backups, it checked a synthetic service through a Sprites Custom API connector. The agent sent no files or secrets to that service.</p><p class="step"><b>3 agents available · 5 tasks scheduled</b><br>2 handoffs · 0 blocked · 38 minutes to print</p><p>The 38 minutes are the simulated project schedule. The test Sprite was stopped afterward. This page replays the same planning logic locally.</p>','Replay this scenario',()=>{$('modal').close();applyProject(sample,false);$('outage').click()})
$('review').onclick=$('brief').onclick=review
$('guide').onclick=()=>modal('Run a rescue','<p><b>1. Take Comet offline.</b> Snowshift checks who can pick up the photos and layout without missing a dependency or exceeding a quota.</p><p><b>2. Review handoffs.</b> Save just the reassigned tasks and where to resume. Switch Ember off to see why the private release check stays put.</p><p><b>3. Try your project.</b> Edit the example JSON, then open it here. Use up to six agents and six tasks. No internet or work accounts required.</p><p>This demo simulates an available shared asset service. The separate Sprite runner checks that service through a real connector before planning.</p>','Save example JSON',()=>saveAs(sample,'snowshift-example.json'))
$('outage').onclick=()=>{const team=project.agents;if(team.some(p=>!p.online))team.forEach(p=>p.online=true);else team[0].online=false;choose();render()}
$('deadline').onchange=e=>{project.deadline=Number(e.target.value);choose();render()}
function applyProject(input,user){
 plan(input)
 project=structuredClone(input);selected=0;custom=user
 document.querySelector('.lead .label').textContent=project.title
 document.querySelector('.info span').textContent=(user?'Local project':'Fictional project')+' · Runs offline · Nothing sent'
 document.querySelector('.panel h2').textContent=user?'Schedule':'Print schedule'
 $('deadline').replaceChildren(...[...new Set([30,40,45,60,project.deadline])].sort((a,b)=>a-b).map(n=>new Option(n+' min',n)))
 $('status').textContent='';render()
}
$('reset').onclick=()=>applyProject(sample,false)
$('import').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 try{if(file.size>32768)throw Error();applyProject(JSON.parse(await file.text()),true)}
 catch{$('status').textContent='Could not open that project. Check the example file under How it works. Maximum file size is 32 KB.'}
 e.target.value=''
}
applyProject(sample,false)
