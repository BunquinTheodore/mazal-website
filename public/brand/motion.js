/* The script behind motion.css, on every page: ends the loading screen, brings blocks in as they come onto the screen, lets
   numbers count, fills the line under the menu, rolls the labels of buttons. The homepage loads this file itself,
   components/Motion.tsx does it on the other pages. Nothing depends on it: without it every page is simply there. */
(()=>{
if(window.mazalMotion)return;window.mazalMotion=true;
const d=document,root=d.documentElement,$=(s,r=d)=>r.querySelector(s),$$=(s,r=d)=>[...r.querySelectorAll(s)];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,EZ='cubic-bezier(.2,.7,.2,1)',wait=ms=>new Promise(ok=>setTimeout(ok,ms));
// the loading screen went away by itself and people are reading: what they can see stays as it is
const late=getComputedStyle($('.ld')).opacity<1;

/* ===== soft wheel scrolling. The other pages have it from components/SmoothScroll.tsx, with the same values ===== */
if(window.Lenis&&!calm)window.lenis=new Lenis({duration:1.15,easing:t=>Math.min(1,1.001-2**(-10*t)),anchors:true,autoRaf:true});

/* ===== the label of a button rolls while the mouse is on it. It is wrapped at that moment, so a button whose words change
   later needs nothing ===== */
if(!calm&&!matchMedia('(forced-colors:active)').matches)for(const type of['pointerover','pointerout'])d.addEventListener(type,e=>{
  const b=e.pointerType==='mouse'&&e.target.closest('.b,.btn,.navbtn'),over=type==='pointerover';
  if(!b||b.disabled||b.contains(e.relatedTarget))return;
  let line=$('.roll>span',b);
  if(!line){
    const text=own(b);if(!over||!text||text.data.trim().length>24)return;
    const box=d.createElement('span');line=d.createElement('span');box.className='roll';line.append(text);box.append(line);b.append(box)}
  const roll=line.roll||=line.animate({transform:['none','translateY(-1.3em)']},{duration:400,easing:EZ,fill:'both'});
  roll.playbackRate=over?1:-1;roll.play()});
$$('.menu div a').forEach((a,i)=>a.style.setProperty('--i',i));

/* ===== the line under the menu. And the glass M of the first screen goes a little faster than the page ===== */
const bar=$('.bar'),glass=calm?null:$('.hero .glass,.dj-glass');let due=0;
const follow=()=>{due=0;const y=scrollY,all=root.scrollHeight-innerHeight;
  if(bar)bar.style.setProperty('--read',all>innerHeight*.4?Math.min(1,y/all).toFixed(4):0);
  if(glass&&y<innerHeight*1.4)glass.style.translate=`0 ${(-y*.09).toFixed(1)}px`};
const ask=()=>{due||(due=requestAnimationFrame(follow))};
addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);follow();

/* ===== what comes in: the outermost of these blocks, each in its own way ===== */
const BLOCKS='h1,h2,h3,p,li,label,dl,figure,.in,.b,.btn,.down,.pp,.glass,.dj-glass,.idx,.rail,.fade,.plan,.box,.paper,.card,.show:not(section),.q,.jstep,.jprogress,.jp-inside,.logo,.brand,.navlinks,.bar nav,.navbtn,.menu,.navburger,.jp-discord,footer nav';
const APART='[hidden],dialog,.ld,.menu div,.navdrawer,.sticky-join-bar,.hp,.honeypot,.sr,.skip,.err,.bar .logo,.bar .brand';
const ROWS=':is(.steps,.rows,.kit,.up-ways,.up-others,.gc-reasons) li,.ses label,.ls li,.q';
// text that React changes by itself has to stay where React put it
const own=el=>{const t=el.childNodes.length===1&&el.firstChild;return t&&t.nodeType===3&&!Object.keys(t).some(k=>k.startsWith('__react'))?t:null};
const kind=el=>el.matches('h1,h2')&&own(el)?'lines':el.matches('.glass,.dj-glass')?'fill':el.matches('.rail')?'rail':el.matches('.show,.fade,.facts')?'open':el.matches(ROWS)?'row':'up';
const seen=el=>{const r=el.getBoundingClientRect();return r.width>0&&r.top<innerHeight&&r.bottom>0};

/* a headline line by line, as its lines stand now. The text node itself goes back in afterwards */
function lines(h){
  const text=h.firstChild,range=d.createRange(),rows=[];let top=null;
  for(const m of text.data.matchAll(/\S+/g)){range.setStart(text,m.index);range.setEnd(text,m.index+m[0].length);
    const y=range.getBoundingClientRect().top;if(top===null||Math.abs(y-top)>4){rows.push([]);top=y}rows.at(-1).push(m[0])}
  h.replaceChildren(...rows.map((words,i)=>{const out=d.createElement('span'),inner=d.createElement('span');out.className='m-l';inner.style.setProperty('--i',i);inner.textContent=words.join(' ')+' ';out.append(inner);return out}));
  return()=>{if($('.m-l',h))h.replaceChildren(text)};
}

/* a number counts up from the smallest one with as many digits, in a place of its own width, so nothing beside it moves.
   Digits that belong to a name, as in TOKEN2049, are left alone */
const COUNTS='.facts b,#who .idx button,.res b';
function count(el,delay){
  const walk=d.createTreeWalker(el,NodeFilter.SHOW_TEXT);let node,m;
  while((node=walk.nextNode())&&!(m=node.data.match(/(?<![\w,.])\d[\d,]*(\.\d+)?/)));
  if(!m)return;
  const full=node.data,end=parseFloat(m[0].replaceAll(',','')),part=m[1]?m[1].length-1:0,from=end<10?1:10**(String(Math.trunc(end)).length-1),commas=m[0].includes(',');
  if(end<=from)return;
  if(getComputedStyle(el).display==='inline'){if(el.getClientRects().length>1)return;const w=el.getBoundingClientRect().width;Object.assign(el.style,{display:'inline-block',width:w+'px',whiteSpace:'nowrap'})}
  const put=v=>{const s=commas?v.toLocaleString('en-US',{minimumFractionDigits:part,maximumFractionDigits:part}):v.toFixed(part);node.data=full.slice(0,m.index)+s+full.slice(m.index+m[0].length)};
  const t0=performance.now()+delay;put(from);
  (function step(t){const p=Math.min(1,Math.max(0,(t-t0)/1100));if(p<1){put(from+(end-from)*(1-(1-p)**3));requestAnimationFrame(step)}else{node.data=full;el.style.display=el.style.width=el.style.whiteSpace=''}})(0);
}

const play=(el,delay)=>{
  const k=el.kind,back=k==='lines'?lines(el):null;el.style.setProperty('--d',delay+'s');
  if(k==='rail')[...el.children].forEach((c,i)=>c.style.setProperty('--i',Math.min(i,9)));
  el.dataset.m=k;for(const n of el.matches(COUNTS)?[el]:$$(COUNTS,el))count(n,delay*1000);
  setTimeout(()=>{delete el.dataset.m;el.style.removeProperty('--d');if(back)back();if(k==='rail')[...el.children].forEach(c=>c.style.removeProperty('--i'))},delay*1000+(k==='rail'?2000:1450));
};
const sight=new IntersectionObserver(es=>{let i=0;for(const e of es)if(e.isIntersecting){sight.unobserve(e.target);play(e.target,Math.min(i++,9)*.07)}},{rootMargin:`0px 0px -${Math.min(40,Math.round(innerHeight*.05))}px`});
const blocks=calm?[]:$$(BLOCKS).filter(el=>!el.parentElement.closest(BLOCKS)&&!el.closest(APART)&&!(late&&seen(el)));
for(const el of blocks){el.kind=kind(el);el.dataset.m='wait'}

/* ===== the loading screen: as long as the type and the pictures of the first screen take, and never long. On the first
   page of a visit the M has time to fill, after that only what is needed ===== */
function open(){
  root.classList.add('ld-open');
  const mark=$('.ld-mark'),logo=$('.bar :is(.logo svg,.brand :is(img,svg))'),end=()=>root.classList.add('ld-done');
  let i=0;for(const el of blocks)if(seen(el))play(el,.08+Math.min(i++,10)*.036);else sight.observe(el);
  if(calm||late||!mark||!logo)return end();
  const a=mark.getBoundingClientRect(),b=logo.getBoundingClientRect();
  mark.animate([{transform:'none'},{transform:`translate(${b.left-a.left}px,${b.top-a.top}px) scale(${b.width/a.width})`}],{duration:root.classList.contains('ld-again')?550:700,easing:EZ,fill:'forwards'}).onfinish=end;
}
(async()=>{
  const pics=$$('.hero img,.first-screen img,.dj-body img').filter(p=>p.loading!=='lazy');
  await Promise.race([Promise.all([d.fonts.ready,...pics.map(p=>p.decode().catch(()=>{}))]),wait(Math.max(300,3000-performance.now()))]);
  if(!calm&&!late&&!root.classList.contains('ld-again')){
    await wait(Math.max(0,850-performance.now()));
    const fill=$('.ld-mark svg+svg');if(fill)await fill.animate([{clipPath:getComputedStyle(fill).clipPath},{clipPath:'inset(0% 0 0)'}],{duration:280,easing:EZ,fill:'forwards'}).finished;
  }
  open();
})().catch(()=>{for(const el of $$('[data-m="wait"]'))delete el.dataset.m;root.classList.add('ld-open','ld-done')});
})();
