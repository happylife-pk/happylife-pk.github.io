'use strict';
const $ = s => document.querySelector(s);
const root = document.documentElement;
const theme = $('.theme');
function setModeLabel(){
  theme.title = root.dataset.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
  theme.setAttribute('aria-label',theme.title);
  $('.brand').setAttribute('aria-label', root.dataset.theme==='dark' ? 'Paper++ · Kai Peng home' : 'Paper · Kai Peng home');
}
setModeLabel();
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  setModeLabel();
  try { localStorage.setItem('kp-appearance',root.dataset.theme); } catch {}
});

// Keep the open sky behind the page. Opaque cards hide stars on their own.
function setupStarfield(){
  const canvas = $('#starfield');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const main = $('main');
  const profile = $('.profile');
  const intro = $('.intro');
  const viewer = $('#viewer');
  const words = document.querySelectorAll('.intro h1,.profiles,.intro p,.section-heading h2,.section-heading .switch,.note,footer');
  let width, height, stars, boxes, frame, last = 0, elapsed = 0, dirty = true;
  const random = (a,b) => a + Math.random() * (b-a);

  function layout(){
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const density = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    ctx.setTransform(density,0,0,density,0,0);
    ctx.lineCap = 'round';
    const side = main.getBoundingClientRect().left;
    const left = profile.getBoundingClientRect().right;
    const gap = intro.getBoundingClientRect().left - left;
    const edgeCount = Math.max(5, Math.round(side / 14));
    stars = [];
    function sprinkle(start, span, count, maxSize, sway){
      for (let i=0;i<count;i++) {
        stars.push({
          x:start+random(.17,.83)*span, y:(i+Math.random())/count,
          speed:random(10,24), phase:random(0,Math.PI*2), size:random(6,maxSize),
          drift:random(sway*.3,sway), light:random(.58,1)
        });
      }
    }
    const edgeSize = Math.max(9,Math.min(side*.65,19));
    sprinkle(0,side,edgeCount,edgeSize,side*.13);
    sprinkle(width-side,side,edgeCount,edgeSize,side*.13);
    if (gap>16) sprinkle(left,gap,4,Math.min(14,gap*.5),gap*.09);
    sprinkle(side,width-2*side,Math.round(width/26),19,22);
    dirty = true;
  }

  function paint(now){
    frame = 0;
    if (root.dataset.theme!=='dark' || document.hidden || viewer.open) return;
    if (!motion.matches) frame = requestAnimationFrame(paint);
    if (last && now-last<32 && !dirty) return;
    if (!motion.matches && last) elapsed += Math.min(now-last,80)/1000;
    last = now;
    if (dirty) {
      boxes = Array.from(words,element=>element.getBoundingClientRect());
      dirty = false;
    }
    ctx.clearRect(0,0,width,height);
    for (const star of stars) {
      const phase = elapsed*.58 + star.phase;
      const x = star.x + Math.sin(phase)*star.drift;
      const y = (star.y*(height+40) + elapsed*star.speed)%(height+40)-20;
      let fade = 1;
      for (const box of boxes) {
        const distance = Math.max(box.left-x,x-box.right,box.top-y,y-box.bottom);
        fade = Math.min(fade,(distance-5)/14);
      }
      if (fade<=0) continue;
      const pulse = .75+.25*Math.sin(phase*2.4);
      const r = star.size*(.37+.15*pulse);
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(r,r);
      ctx.globalAlpha = star.light*fade*pulse;
      ctx.fillStyle = '#ffdb80';
      ctx.beginPath();
      ctx.moveTo(0,-1);
      ctx.bezierCurveTo(.13,-.35,.24,-.15,.89,0);
      ctx.bezierCurveTo(.24,.15,.13,.35,0,1);
      ctx.bezierCurveTo(-.13,.35,-.24,.15,-.89,0);
      ctx.bezierCurveTo(-.24,-.15,-.13,-.35,0,-1);
      ctx.fill();
      if (star.size >= 12) {
        ctx.strokeStyle = 'rgba(255,253,228,.82)';
        ctx.lineWidth = .115;
        ctx.beginPath();
        ctx.moveTo(-.23,0);ctx.lineTo(.23,0);
        ctx.moveTo(0,-.23);ctx.lineTo(0,.23);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  function refresh(){
    cancelAnimationFrame(frame);
    last = 0;
    if (root.dataset.theme!=='dark' || document.hidden || viewer.open) return;
    if (!stars || width!==canvas.clientWidth || height!==canvas.clientHeight) layout();
    dirty = true;
    frame = requestAnimationFrame(paint);
  }
  function reposition(){
    dirty = true;
    if (!frame && motion.matches) refresh();
  }
  window.addEventListener('scroll',reposition,{passive:true});
  window.addEventListener('resize',refresh);
  document.addEventListener('visibilitychange',refresh);
  viewer.addEventListener('close',refresh);
  motion.addEventListener('change',refresh);
  theme.addEventListener('click',refresh);
  new ResizeObserver(reposition).observe(main);
  document.fonts.ready.then(reposition);
  refresh();
}
setupStarfield();

const papers = $('#papers');
const tabs = document.querySelectorAll('[data-view]');
function showAll(all){
  papers.classList.toggle('all',all);
  tabs.forEach(button => button.setAttribute('aria-pressed',String((button.dataset.view==='all')===all)));
}
tabs.forEach(button => button.addEventListener('click',() => {
  showAll(button.dataset.view==='all');
  if(location.hash && document.getElementById(location.hash.slice(1))?.matches('article[data-additional]') && !papers.classList.contains('all')) {
    history.replaceState(null,'','#publications');
    $('#publications').scrollIntoView();
  }
}));
const nav = [...document.querySelectorAll('nav a')];
function active(id) {
  nav.forEach(a => a.hash==='#'+id ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
}
function reflectHash() {
  const target = document.getElementById(location.hash.slice(1));
  if(target?.matches('article[data-additional]')) showAll(true);
  if(target?.matches('article')) active('publications');
  else active(target?.id || 'about');
}
reflectHash();
window.addEventListener('hashchange',reflectHash);
document.querySelectorAll('.news a').forEach(a=>a.addEventListener('click',()=>{
  if(document.getElementById(a.hash.slice(1))?.hasAttribute('data-additional')) showAll(true);
}));
document.addEventListener('scroll',()=>{
  const atTop=window.scrollY<25;
  const atBottom=window.innerHeight+window.scrollY>=root.scrollHeight-3;
  const news=$('#news').getBoundingClientRect();
  const pubs=$('#publications').getBoundingClientRect();
  const honors=$('#honors').getBoundingClientRect();
  const twoColumns=news.right<=pubs.left;
  if(atTop) active('about');
  else if(twoColumns){
    // The sidebar shares vertical space with publications. Respect explicit sidebar links.
    if(location.hash==='#news' && news.top<145 && news.bottom>105) active('news');
    else if(location.hash==='#honors' && honors.top<window.innerHeight && honors.bottom>105) active('honors');
    else active(pubs.top<140 || atBottom ? 'publications' : 'about');
  }
  else if(atBottom) active(location.hash==='#news' && news.bottom>105?'news':'honors');
  else if(honors.top<145) active('honors');
  else if(news.top<145 && news.bottom>105) active('news');
  else active(pubs.top<140?'publications':'about');
},{passive:true});

const dialog = $('#viewer');
const image = $('#enlarged');
const stage = $('#figure-stage');
const scales = [...document.querySelectorAll('[data-scale]')];
let scale = 1;
function magnify(next, point) {
  // Keep the point of interest in view when switching magnification.
  const box = image.getBoundingClientRect();
  const center = stage.getBoundingClientRect();
  const x = point?.clientX ?? center.left + stage.clientWidth / 2;
  const y = point?.clientY ?? center.top + stage.clientHeight / 2;
  const fx = box.width ? (x - box.left) / box.width : .5;
  const fy = box.height ? (y - box.top) / box.height : .5;
  scale = next;
  stage.style.setProperty('--zoom', next);
  stage.classList.toggle('zoomed', next > 1);
  scales.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.scale === next)));
  stage.scrollLeft = next === 1 ? 0 : fx * image.offsetWidth - stage.clientWidth / 2;
  stage.scrollTop = next === 1 ? 0 : fy * image.offsetHeight - stage.clientHeight / 2;
}
scales.forEach(b => b.addEventListener('click',()=>magnify(+b.dataset.scale)));
let drag;
image.addEventListener('pointerdown',e=>{
  drag = null;
  if (e.pointerType !== 'mouse' || scale === 1 || e.button !== 0) return;
  drag = {x:e.clientX, y:e.clientY, left:stage.scrollLeft, top:stage.scrollTop, moved:false};
  image.setPointerCapture(e.pointerId);
});
image.addEventListener('pointermove',e=>{
  if (!drag || !image.hasPointerCapture(e.pointerId)) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.moved && Math.hypot(dx,dy) < 4) return;
  drag.moved = true;
  stage.classList.add('moving');
  stage.scrollLeft = drag.left - dx;
  stage.scrollTop = drag.top - dy;
});
image.addEventListener('lostpointercapture',()=>stage.classList.remove('moving'));
image.addEventListener('click',e=>{
  if (!drag?.moved) magnify(scale === 1 ? 2 : 1, e);
  drag = null;
});
const frames = [...document.querySelectorAll('[data-frame]')];
let gallery = [];
let frame = 0;
function displayFigure(index) {
  frame = index;
  const button = gallery[index];
  const original = button.querySelector('.view img, .view image');
  image.src = original.getAttribute('src') || original.getAttribute('href');
  image.alt = button.dataset.caption;
  stage.style.setProperty('--ratio', original.getAttribute('width') / original.getAttribute('height'));
  magnify(1);
  $('#description').textContent = button.dataset.caption;
  frames.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
}
frames.forEach((button,i)=>button.addEventListener('click',()=>displayFigure(i)));
dialog.addEventListener('keydown',e=>{
  if (dialog.classList.contains('bibtex') || scale!==1 || e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.key==='ArrowLeft' || e.key==='ArrowRight') {
    e.preventDefault();
    displayFigure((frame+(e.key==='ArrowRight'?1:-1)+gallery.length)%gallery.length);
    if (frames.includes(document.activeElement)) frames[frame].focus();
  }
});
const bib = $('#entry');
const statusText = $('#status');
papers.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button) return;
  const item=button.closest('article');
  const citation=button.classList.contains('cite-button');
  $('#dialog-title').textContent=citation ? 'BibTeX' : item.querySelector('h3').textContent;
  dialog.classList.toggle('bibtex',citation);
  $('#artwork').hidden=citation;
  $('#bib').hidden=!citation;
  if(citation) {
    bib.textContent=item.querySelector('template.citation').content.textContent;
    statusText.textContent='';
  } else {
    gallery=[...item.querySelectorAll('.figure')];
    displayFigure(gallery.indexOf(button));
  }
  dialog.showModal();
});
$('.close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',event=>{
  const r=dialog.getBoundingClientRect();
  if(event.target===dialog && (event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)) dialog.close();
});
$('#copy').addEventListener('click',async()=>{
  try {
    await navigator.clipboard.writeText(bib.textContent);
    statusText.textContent='Copied';
  } catch {
    const range=document.createRange();
    range.selectNodeContents(bib);
    const selection=window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    statusText.textContent='Text selected. Use your device’s Copy command.';
  }
});
