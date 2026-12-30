'use strict';
(() => {
const $ = (q, root = document) => root.querySelector(q);
const $$ = (q, root = document) => [...root.querySelectorAll(q)];
const main = $('#main'), dialog = $('dialog'), input = $('#query');
const issues = window.issues;
const browse = $('[data-action=browse]');
const asset = name => window.inlineAssets?.[name] || 'media/' + encodeURIComponent(name);
const esc = str => String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paths = {
  expand:'<path d="M8 3H3v5M16 3h5v5M3 16v5h5m8 0h5v-5"/>',
  search:'<circle cx="10.5" cy="10.5" r="7.6"/><path d="m16 16 5 5"/>',
  moon:'<path d="M20.8 14a9 9 0 0 1-10.9-11 9.1 9.1 0 1 0 10.9 11Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1m0-15.6-2.1 2.1M6.3 17.7l-2.1 2.1"/>',
  book:'<path d="M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1Zm0 0v14"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  save:'<path d="M5 21V4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-4.5Z"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  list:'<path d="M4 5h.1M4 12h.1M4 19h.1M9 5h12M9 12h12M9 19h12" stroke-width="2"/>',
  close:'<path d="M5 5l14 14M5 19 19 5"/>',
  audio:'<path d="M2 11v2m4-6v10m4-14v18m4-13v8m4-11v14m4-9v4" stroke-width="2"/>',
  play:'<path fill="currentColor" d="m7 4 12 8-12 8Z"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>'
};
function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${paths[name]||paths.book}</svg>`;
}
function read(key, fallback) {
  try {return JSON.parse(localStorage.getItem('sj:'+key)) ?? fallback} catch {return fallback}
}
function write(key,val) {
  try {localStorage.setItem('sj:'+key,JSON.stringify(val));return true} catch {return false}
}
let saved = new Set(read('saved',[])), night=read('night',false);
let layout=read('layout','list'), size=read('size',1), category='', route='';
let cleanups=[], messageTimer;
function notify(message) {
  clearTimeout(messageTimer);
  $('#notice').textContent=message;
  messageTimer=setTimeout(()=>$('#notice').textContent='',1850);
}
function theme() {
  document.documentElement.classList.toggle('night',night);
  const b=$('[data-action=theme]');
  b.title=night?'切换到日间模式':'切换到夜间模式';
  b.setAttribute('aria-label',b.title);
  b.innerHTML=icon(night?'sun':'moon')+(night?'日间模式':'夜间模式');
}
function bookmark(a) {
  const isSaved=saved.has(a.id);
  const label=isSaved?'取消收藏':'收藏文章';
  return `<button class="save" data-save="${a.id}" aria-label="${label}《${esc(a.title)}》" aria-pressed="${isSaved}" title="${label}">${icon('save')}</button>`;
}
function details(a) {
  return `<span class="meta"><span>${esc(a.category)}</span><i></i>${icon('clock')}${a.minutes} 分钟${a.feature?`<i></i>${icon(a.icon)}${esc(a.feature)}`:''}</span>`;
}
const articles=issues.map(a=>({...a,href:'#read/'+a.id,imprint:'万象',src:asset(a.cover)}));
const feedOrder=window.publicationOrder;
const catalogue=articles.slice().sort((a,b)=>feedOrder.indexOf(a.id)-feedOrder.indexOf(b.id));
const index=new Map(articles.map(a=>[a.id,a]));

const standfirst={
  bench:'住在这里，我们会慢慢认识哪些人？',
};
const teaser=a=>standfirst[a.id]||a.deck;
const readTime=a=>a.minutes?`${a.minutes} 分钟`:'交互';
const art=window.perspectiveArt;
// Keep short clauses together when a headline or description wraps.
function phrases(text,separator=/(?<=[，、])/){
  return text.split(separator).map(part=>`<span>${esc(part)}</span>`).join('');
}
function storyRow(a){
  const {icon:emblem,figure,tone}=art(a);
  return `<article class="story" style="--tone:${tone}">
    <a class="storyLink" href="${a.href}">
      <div class="storyMeta">${emblem}<span>${esc(a.category)}</span><small>${readTime(a)}</small></div>
      <div class="storyText"><h2>${phrases(a.title)}</h2><p>${phrases(teaser(a))}</p></div>
      <div class="storyArt">${figure}</div>
    </a>
    ${bookmark(a)}
  </article>`;
}
function illustration(a){
  const {large,alt}=art(a);
  return `<button type="button" class="cover-art" data-action="cover" data-edition="${a.id}" aria-label="放大封面插画">
    <img src="${esc(large)}" width="1536" height="1024" fetchpriority="high" alt="${esc(alt)}">
    <span class="magnify">${icon('expand')}</span>
  </button>`;
}
function front(){
  const [lead,...rest]=catalogue;
  return `<article class="feature" aria-label="最新文章">
    <div class="featureCopy">
      <div class="featureKicker"><strong>最新文章</strong><i></i>${esc(lead.category)} · ${readTime(lead)}</div>
      <h1><a href="${lead.href}">${phrases(lead.title)}</a></h1>
      ${lead.en?`<div class="featureEnglish" lang="en">${esc(lead.en)}</div>`:''}
      <p>${phrases(lead.deck,/(?<=。)/)}</p>
      <div class="featureActions">
        <a class="begin" href="${lead.href}">${icon('book')}开始阅读</a>
        ${bookmark(lead)}
      </div>
    </div>
    ${illustration(lead)}
  </article>
  <section class="storyList" aria-label="更多文章">${rest.map(storyRow).join('')}</section>`;
}
function card(a){
  const {figure,tone,icon:emblem}=art(a);
  return `<article class="card" style="--tone:${tone}">
    <a href="${a.href}">
      <div class="thumb">${figure}</div>
      <div class="info">
        <div class="type">${emblem}${esc(a.imprint)} · ${esc(a.category)}</div>
        <h3>${esc(a.title)}</h3>
        <p>${esc(teaser(a))}</p>
        <div class="date">${a.date?`<time>${a.date.replaceAll('-','.')}</time><i></i>`:''}${readTime(a)}</div>
      </div>
    </a>${bookmark(a)}
  </article>`;
}
function layoutTools(){
  return `<div class="switch view" role="group" aria-label="文章排列方式">
    ${['grid','list'].map((key,i)=>`<button data-layout="${key}" title="${i?'列表':'网格'}" aria-label="${i?'列表':'网格'}" aria-pressed="${layout===key}">${icon(key)}</button>`).join('')}
  </div>`;
}
function articleList(rows){
  return layout==='grid'
    ? `<div class="cards grid">${rows.map(card).join('')}</div>`
    : `<div class="storyList">${rows.map(storyRow).join('')}</div>`;
}
function home(expanded=false){
  browse.setAttribute('aria-expanded',String(expanded));
  if(!expanded)category='';
  const categories=['',...new Set(catalogue.map(a=>a.category))];
  const rows=category?catalogue.filter(a=>a.category===category):catalogue;
  const showLead=!expanded||(!category&&layout==='list');
  main.innerHTML=`<div id="articleOptions" ${expanded?'':'hidden'}>
    <div class="filters" role="group" aria-label="文章类别">
      ${categories.map(c=>`<button data-category="${esc(c)}" aria-pressed="${category===c}">${esc(c)||'全部'}</button>`).join('')}
    </div>
    ${layoutTools()}
  </div>${showLead?front():articleList(rows)}`;
}
function savedPage(){
  // Display only published articles without changing earlier bookmarks.
  const rows=catalogue.filter(a=>saved.has(a.id));
  main.innerHTML=`<section class="collection">
    <div class="sectionHead"><h1>我的收藏</h1>${layoutTools()}</div>
    ${rows.length?articleList(rows):`<div class="empty">${icon('save')}<h2>还没有收藏</h2><p>轻点文章旁的书签，就能在这里找到它。</p><a class="start" href="#home">浏览文章</a></div>`}
    <p class="local">收藏保存在当前浏览器中。</p>
  </section>`;
}

const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function block([tag,text,label,length],seen) {
  if(tag==='widget') return `<figure class="widget" data-widget="${esc(text)}"></figure>`;
  if(tag==='audio') return `<div class="player" data-label="${label}">
    <audio preload="metadata" src="${asset(text)}"></audio>
    <button aria-label="播放片段 ${label}">${icon('play')}</button>
    <b>片段 ${label}</b>
    <input aria-label="片段 ${label} 播放进度" type="range" min="0" max="${length}" step="0.01" value="0">
    <span>0:00 / ${clock(length)}</span>
    </div>`;
  if(tag==='recall')return `<p><button type="button" data-recall="${esc(label)}" aria-haspopup="dialog" class="recall-plate">${text}</button></p>`;
  if(tag==='image' && Object.hasOwn(paperPlates,label)){
    const n=(seen.get(label)||0)+1;
    seen.set(label,n);
    return paperFigure(label,asset(text),length,n);
  }
  if(tag==='image')return `<img src="${asset(text)}" alt="${esc(label)}">`;
  return `<${tag}>${text}</${tag}>`;
}
function player(el) {
  const audio=$('audio',el), slider=$('input',el), b=$('button',el);
  const label='片段 '+el.dataset.label;
  const state=()=>{
    b.innerHTML=icon(audio.paused?'play':'pause');
    b.setAttribute('aria-label',(audio.paused?'播放':'暂停')+label);
  };
  audio.ontimeupdate=()=>{
    slider.value=audio.currentTime;
    $('span',el).textContent=clock(audio.currentTime)+' / '+clock(+slider.max);
    slider.setAttribute('aria-valuetext',audio.currentTime.toFixed(1)+' 秒');
  };
  audio.onplay=audio.onpause=audio.onended=state;
  b.onclick=async()=>{
    if(!audio.paused){audio.pause();return;}
    for(const other of $$('audio')){
      if(other!==audio && !other.paused) {other.pause();other.currentTime=0;}
    }
    try {if(audio.ended) audio.currentTime=0; await audio.play();}
    catch(e){if(e.name!=='AbortError')notify('这段声音暂时无法播放，请重新打开文章。');}
  };
  slider.oninput=()=>audio.currentTime=+slider.value;
  cleanups.push(()=>audio.pause());
}
function fontTools(){return `<div role="group" aria-label="阅读字号" class="switch fonts">
            ${['小','中','大'].map((txt,i)=>`<button data-font="${i}" aria-label="${txt}字号" aria-pressed="${size===i}">字</button>`).join('')}
          </div>`}
function essaySection(key) {
  if(key==='canopy')key='boundary';
  if(key==='rings'){document.getElementById('rings')?.scrollIntoView({block:'start'});return}
  const heading=$$('.essay .prose h2').find(el=>el.dataset.section===key);
  if(!heading){window.scrollTo(0,0);return}
  heading.focus({preventScroll:true});
  heading.scrollIntoView({block:'start'});
}
function reader(a) {
  const seen=new Map();
  const next=articles[(articles.indexOf(a)+1)%articles.length];
  const sections=a.sections||[];
  const contents=sections.length ? `<nav class="essaySections" aria-label="篇内目录">${sections.map(([key,label])=>
    `<a href="${a.href}/${esc(key)}">${esc(label)}</a>`).join('')}</nav>` : '';
  main.innerHTML=`<article class="essay">
    <header class="essayHead printHead"><div class="printText">
      <div class="eyebrow"><a href="#home">万象</a>${details(a)}</div>
      <h1>${phrases(a.title)}</h1>
      ${contents}
      <div class="byline">
        <time>${a.date.replace('-',' 年 ').replace('-',' 月 ')} 日</time>
        <div class="typeTools">
          ${fontTools()}
          ${bookmark(a)}
        </div>
      </div>
    </div>${illustration(a)}</header>
    <div class="prose" data-size="${size}">${a.blocks.map(b=>block(b,seen)).join('')}</div>
    <div class="endmark" aria-hidden="true">✳</div>
    <div class="more">${issues.length>1?`<h2>再读一篇</h2>${card(next)}`:''}<a href="#home">返回首页</a></div>
  </article>`;
  if(sections.length) $$('.essay .prose h2').forEach((el,i)=>{
    el.dataset.section=sections[i][0];
    el.tabIndex=-1;
  });
  $$('.player').forEach(player);
}
function progress() {
  const height=document.documentElement.scrollHeight-window.innerHeight;
  $('.progress').style.transform='scaleX('+(route.startsWith('read/')&&height?Math.min(scrollY/height,1):0)+')';
}
const zoom=$('#artZoom');
const labels={home:'',saved:'我的收藏'};
function render(){
  if(dialog.open)dialog.close();
  if(zoom.open)zoom.close();
  let [page,id,section]=location.hash.slice(1).split('/');
  if(page==='read'&&['room-tone','forest-light'].includes(id)){
    notify('这篇文章已撤下。这里是本刊的其他文章。');

  }
  const a=page==='read'&&index.get(id);
  // #wanxiang and #library now share the home feed, including offline.
  if(!a&&!Object.hasOwn(labels,page)){
    if(page)history.replaceState(null,'','#home');
    page='home';
  }
  const key=a?'read/'+id:page;
  if(a?.sections&&route===key){essaySection(section);return}
  cleanups.splice(0).forEach(fn=>fn());
  route=key;
  category='';
  const title=a?a.title:labels[page];
  document.title=(title?title+' · ':'')+'视角 · Perspectives';
  browse.hidden=page!=='home';
  browse.setAttribute('aria-expanded','false');
  if(browse.hidden)browse.removeAttribute('aria-controls');
  else browse.setAttribute('aria-controls','articleOptions');
  for(const el of $$('[data-nav]')){
    if(el.dataset.nav===page)el.setAttribute('aria-current','page');
    else el.removeAttribute('aria-current');
  }
  main.className='wrap '+(a?'reading':page);
  if(a)reader(a);
  else if(page==='home')home();
  else savedPage();
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
  if(a?.sections&&section)essaySection(section);
  progress();
}
const corpus=new Map();
function searchable(a){
  if(!corpus.has(a.id)){
    const source=document.createElement('template');
    source.innerHTML=a.blocks.map(b=>b[1]).join(' ');
    corpus.set(a.id,[a.imprint,a.title,a.category,a.deck,teaser(a),a.feature,a.en,source.content.textContent].join(' ').toLocaleLowerCase());
  }
  return corpus.get(a.id);
}
function search(){
  const q=input.value.trim().toLocaleLowerCase();
  const matches=catalogue.filter(a=>!q||searchable(a).includes(q));
  $('.matches').innerHTML=matches.length?matches.map(a=>`<a href="${a.href}"><span class="matchArt">${art(a).figure}</span><div>${esc(a.title)}<small>${a.imprint} · ${esc(a.category)}${a.minutes?' · '+a.minutes+' 分钟':''}</small></div></a>`).join(''):'<p>没有找到相关内容，换个词试试。</p>';
}
zoom.onclick=e=>{if(e.target===zoom||e.target.closest('button'))zoom.close()};
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault();
    if(zoom.open)zoom.close();
    $('[data-action=search]').click();
  }
});

input.oninput=search;
dialog.onclick=e=>{if(e.target===dialog || e.target.closest('a'))dialog.close()};
document.addEventListener('click',e=>{
  const link=e.target.closest('a');
  if(link&&link.getAttribute('href')===location.hash&&location.hash){
    e.preventDefault();
    if(route==='home'){home();window.scrollTo(0,0);}
    else if(route.startsWith('read/')&&location.hash.split('/')[2])essaySection(location.hash.split('/')[2]);
    else window.scrollTo(0,0);
  }
  const b=e.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if(d.action==='cover'){
    const r=index.get(d.edition),img=$('img',zoom);
    img.dataset.edition=r.id;img.alt=art(r).alt;img.src=r.src;zoom.showModal();
  }
  if(d.action==='top')window.scrollTo(0,0);
  if(d.action==='theme'){night=!night;write('night',night);theme();}
  if(d.action==='search'){input.value='';search();dialog.showModal();input.focus();}
  if(d.action==='close')dialog.close();
  if(d.action==='browse'){
    home(browse.getAttribute('aria-expanded')!=='true');
    window.scrollTo(0,0);
    if(browse.getAttribute('aria-expanded')==='true')$('[data-category][aria-pressed=true]').focus({preventScroll:true});
  }
  if(d.layout||d.category!==undefined){
    if(d.layout){layout=d.layout;write('layout',layout);}
    else category=d.category;
    if(route==='saved')savedPage();
    else home(true);
    $(d.layout?'[data-layout][aria-pressed=true]':'[data-category][aria-pressed=true]').focus({preventScroll:true});
  }
  if(d.font!==undefined){
    size=+d.font; write('size',size);$('.prose').dataset.size=size;
    for(const btn of $$('[data-font]'))btn.setAttribute('aria-pressed',btn===b);
    progress();
  }
  if(d.save){
    const id=d.save;
    if(saved.has(id))saved.delete(id);else saved.add(id);
    const stored=write('saved',[...saved]);
    if(route==='saved')savedPage();
    else for(const el of $$('button[data-save]')){
      if(el.dataset.save===id)el.outerHTML=bookmark(index.get(id));
    }
    notify((saved.has(id)?'已收藏':'已取消收藏')+(stored?'':' · 仅本次有效'));
  }
});
window.addEventListener('hashchange',render);
window.addEventListener('scroll',progress,{passive:true});
window.addEventListener('resize',progress);
$('[data-action=search]').innerHTML=$('.find label').innerHTML=icon('search');
$('[data-action=close]').innerHTML=icon('close');
$('[data-nav=saved]').innerHTML=icon('save');
$('button',zoom).innerHTML=icon('close');
theme();
render();
})();
