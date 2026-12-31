const MUSIC={"title":{"length":105.40908,"files":["title"]},"sentinel-1":{"length":45.71429,"files":["sentinel-1"]},"exile-1":{"length":42.6087,"files":["exile-1"]},"furnace-1":{"length":52.17391,"files":["furnace-1"]},"widow-1":{"length":43.63636,"files":["widow-1"]},"grove-1":{"length":59.17808,"files":["grove-1"]},"gale-1":{"length":49.65517,"files":["gale-1.base","gale-1.gale","gale-1.bolt","gale-1.hymn"]},"whale-1":{"length":58.60465,"files":["whale-1"]},"island-1":{"length":66.66667,"files":["island-1"]},"eclipse-1":{"length":58.18182,"files":["eclipse-1"]},"harrow-1":{"length":46.15385,"files":["harrow-1"]}}
// The download page: the altarpiece leans with the pointer, the Ten step forward, and the game's own score follows along.
const $=(s,from=document)=>from.querySelector(s),$$=(s,from=document)=>[...from.querySelectorAll(s)],root=document.documentElement
const still=matchMedia('(prefers-reduced-motion:reduce)').matches

// ---- Which button is theirs
const agent=navigator.userAgent,touch=/Android|iPhone|iPad/.test(agent)||/Mac/.test(agent)&&navigator.maxTouchPoints>1,os=touch?'':/Mac/.test(agent)?'Mac':/Win/.test(agent)?'Win':''
for(const a of $$('.get a'))a.classList.toggle('yours',a.dataset.os===(os||'Win'))
for(const w of $$('.ways [data-os]'))w.classList.toggle('yours',w.dataset.os===os)
if(os==='Mac'){for(const g of $$('.get'))g.prepend($('[data-os=Mac]',g));$('.ways').prepend($('.ways [data-os=Mac]'));$('[data-get]').href=$('.get [data-os=Mac]').href}
// A phone cannot run it, so the button in the bar goes to the big ones instead of fetching a quarter of a gigabyte.
if(touch)$('[data-get]').href='#top'

// ---- The score. Files start .15 s before their first bar and ring on past the last, so each round is laid over the end of the one before.
const PRE=.15
class Score{
  on=false;name='title';shelf=new Map()
  async start(){
    this.on=true;root.classList.add('on')
    if(!this.ctx){this.ctx=new AudioContext();this.out=this.ctx.createGain();this.out.gain.value=.55;this.out.connect(this.ctx.destination);setInterval(()=>this.lay(),500)}
    await this.ctx.resume();if(!this.take)void this.play(this.name)
  }
  stop(){this.on=false;root.classList.remove('on');this.hush(.6)}
  hush(time){
    const t=this.take;this.take=undefined
    if(t){t.gain.gain.setTargetAtTime(0,this.ctx.currentTime,time/3);setTimeout(()=>{for(const s of t.playing)s.stop();t.gain.disconnect()},time*2000)}
  }
  load(name){
    let job=this.shelf.get(name);this.shelf.delete(name)
    job??=Promise.all(MUSIC[name].files.map(async f=>this.ctx.decodeAudioData(await(await fetch('page/'+f+'.mp3')).arrayBuffer())));this.shelf.set(name,job)
    job.catch(()=>this.shelf.delete(name))
    // Decoded music is heavy: two pieces are enough to go back and forth between.
    for(const old of [...this.shelf.keys()].slice(0,-2))this.shelf.delete(old)
    return job
  }
  async play(name){
    if(this.name===name&&this.take)return
    this.name=name;if(!this.on)return
    const reels=await this.load(name).catch(()=>undefined)
    if(!reels||this.name!==name||!this.on||this.take?.name===name)return
    this.hush(1.4)
    const gain=this.ctx.createGain(),now=this.ctx.currentTime;gain.connect(this.out);gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(1,now+.9)
    this.take={name,reels,gain,at:now+.3,rounds:0,playing:new Set()};this.lay()
  }
  lay(){
    const t=this.take;if(!t)return
    while(t.at+MUSIC[t.name].length*t.rounds-PRE<this.ctx.currentTime+3){
      const when=t.at+MUSIC[t.name].length*t.rounds++-PRE
      for(const buffer of t.reels){const s=this.ctx.createBufferSource();s.buffer=buffer;s.connect(t.gain);s.start(Math.max(0,when));t.playing.add(s);s.onended=()=>t.playing.delete(s)}
    }
  }
}
const score=new Score(),button=$('.music'),word=$('.music-word')
let wants=true;try{wants=localStorage.getItem('music')!=='off'}catch{}
const music=on=>{
  void(on?score.start():score.stop());button.setAttribute('aria-pressed',on);word.textContent=on?'Music on':'Play the music'
  try{localStorage.setItem('music',on?'on':'off')}catch{}
  $('.hear').textContent=on?'Its theme is playing':'Hear its theme'
}
button.addEventListener('click',()=>{wants=false;music(!score.on)})
// Browsers keep a page silent until it is touched. The first touch anywhere starts the music, unless it was turned off before.
const wake=e=>{
  if(!wants||e.target.closest?.('.music'))return
  if(e.type==='keydown'&&['Tab','Shift','Control','Meta','Alt','Escape'].includes(e.key))return
  wants=false;music(true)
}
for(const type of ['click','keydown'])document.addEventListener(type,wake)
document.addEventListener('visibilitychange',()=>{if(score.ctx)void(document.hidden?score.ctx.suspend():score.on&&score.ctx.resume())})

// ---- The Ten
const stage=$('.stage'),row=$('.row'),picks=$$('button',row),figure=$('.figure img'),worlds=$$('.worlds img')
function choose(b,play=true){
  const d=b.dataset
  for(const p of picks)p.setAttribute('aria-pressed',p===b)
  figure.src='page/'+d.face+'.webp';$('h3',stage).textContent=d.name;$('.place',stage).textContent=d.place;$('.story',stage).textContent=d.story
  // The new world is brought up over the old one once it has arrived.
  const [next,old]=worlds,src='page/'+d.world+'.jpg'
  if(old.getAttribute('src')!==src){next.src=src;next.decode().catch(()=>{}).then(()=>{if(next.getAttribute('src')!==src)return;next.classList.add('now');old.classList.remove('now');if(worlds[0]===next)worlds.reverse()})}
  stage.classList.remove('swap');void stage.offsetWidth;stage.classList.add('swap')
  if(play)void score.play(d.music)
  if(row.scrollWidth>row.clientWidth)row.scrollTo({left:b.offsetLeft-row.clientWidth/2+b.offsetWidth/2,behavior:still?'auto':'smooth'})
}
const chosen=()=>picks.find(p=>p.getAttribute('aria-pressed')==='true')
picks.forEach(b=>b.addEventListener('click',()=>choose(b)))
row.addEventListener('keydown',e=>{const by={ArrowRight:1,ArrowLeft:-1}[e.key];if(!by)return;e.preventDefault();const next=picks[(picks.indexOf(document.activeElement)+by+picks.length)%picks.length];next.focus();choose(next)})
choose(picks[0],false);stage.classList.remove('swap')
$('.hear').addEventListener('click',()=>{wants=false;score.name=chosen().dataset.music;music(true)})
for(const s of $$('.stand'))s.addEventListener('click',()=>{choose(picks.find(p=>p.dataset.name===s.getAttribute('aria-label')))})

// ---- What is on the screen
const hero=$('.hero'),film=$('.film video')
new IntersectionObserver(([e])=>{root.classList.toggle('past',!e.isIntersecting);if(e.isIntersecting)void score.play('title')},{rootMargin:'-120px 0px 0px'}).observe($('.hero .get'))
new IntersectionObserver(([e])=>{if(e.isIntersecting){film.preload='auto';if(!still)void film.play().catch(()=>{});else film.controls=true}else film.pause()},{threshold:.15}).observe(film)
const seen=new IntersectionObserver(list=>{for(const e of list)if(e.isIntersecting){e.target.classList.add('seen');seen.unobserve(e.target)}},{rootMargin:'0px 0px -8% 0px'})
for(const s of $$('.show'))seen.observe(s)
if(!still){
  $('.embers').innerHTML=Array.from({length:46},(_,i)=>`<i style="left:${(23*i+13)%97}%;top:${40+(71*i+7)%60}%;--s:${1.5+(i*7)%5*.6}px;animation-delay:-${(i*2.37)%19}s;animation-duration:${10+i%7*2}s"></i>`).join('')
  const altar=$('.altar').style
  hero.addEventListener('pointermove',e=>{altar.setProperty('--px',(e.clientX/innerWidth-.5).toFixed(3));altar.setProperty('--py',(e.clientY/innerHeight-.5).toFixed(3))},{passive:true})
}

// ---- When it was last updated, from the same list the game itself goes by
fetch('beta.json').then(r=>r.json()).then(({made})=>{const w=$('.when');w.textContent='Last updated '+new Date(made*1000).toLocaleString(undefined,{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'});w.hidden=false}).catch(()=>{})
