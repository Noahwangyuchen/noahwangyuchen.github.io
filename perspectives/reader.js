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

// Explicit language links work even in a new browser. Keep the original article hashes.
const requested=new URLSearchParams(location.search).get('lang');
let en=(['en','zh'].includes(requested)?requested:read('language','zh'))==='en';
const t=(zh,english)=>en?english:zh;
const languageLink=$('.language');
const motto=()=>t('一个人只能亲自经历有限的人生，但可以不断认识别人是怎样看待世界的。',
  'We each have only one life to live, but we can keep learning how other people see the world.');
function setLanguage(){
  const lang=t('zh','en'), other=t('en','zh');
  document.documentElement.lang=t('zh-CN','en');
  const url=new URL(location.href);
  if(url.protocol!=='file:' && (url.searchParams.has('lang') || en)){
    url.searchParams.set('lang',lang);
    history.replaceState(history.state,'',url);
  }
  url.searchParams.set('lang',other);
  languageLink.href=url.href;
  languageLink.lang=languageLink.hreflang=other;
  languageLink.innerHTML=t('<span class="fullName">English</span><span class="shortName">EN</span>','中文');
  function label(el,text,tooltip=false){
    el.setAttribute('aria-label',text);
    if(tooltip)el.title=text;
  }
  label(languageLink,t('Read in English','切换至中文'),true);
  label($('.mast'),t('主导航','Main navigation'));
  label($('.brand'),t('Perspectives · 首页','Perspectives · Home'));
  $('.aboutLink').textContent=t('关于','About');
  label(browse,t('筛选与排列','Filter and change layout'),true);
  $('span',browse).textContent=t('筛选','Filter');
  const searchLabel=t('搜索文章','Search articles');
  label($('[data-action=search]'),searchLabel,true);
  label($('[data-nav=saved]'),t('我的收藏','Saved articles'),true);
  label(dialog,searchLabel);
  label(input,searchLabel);
  input.placeholder=searchLabel;
  label($('[data-action=close]'),t('关闭搜索','Close search'));
  label($('#artZoom'),t('封面插画','Cover illustration'));
  label($('[data-action=dismiss]'),t('关闭插画','Close illustration'));
  label($('#paperZoom'),t('资料原图','Source image'));
  $('[data-scale]').textContent=t('查看细节','See details');
  label($('[data-close-paper]'),t('关闭原图','Close image'));
  $('[data-close-paper]').textContent=t('关闭 ×','Close ×');
  $('footer p').textContent=motto();
  $('[data-action=top]').textContent=t('回到顶部','Back to top');
  $('meta[name=description]').content=motto();
  theme();
}
function notify(message) {
  clearTimeout(messageTimer);
  $('#notice').textContent=message;
  messageTimer=setTimeout(()=>$('#notice').textContent='',1850);
}
function theme() {
  document.documentElement.classList.toggle('night',night);
  const b=$('[data-action=theme]');
  b.title=night?t('切换到日间模式','Switch to light mode'):t('切换到夜间模式','Switch to dark mode');
  b.setAttribute('aria-label',b.title);
  b.innerHTML=icon(night?'sun':'moon')+(night?t('日间模式','Light mode'):t('夜间模式','Dark mode'));
}
function bookmark(a) {
  const isSaved=saved.has(a.id);
  const label=isSaved?t('取消收藏','Remove bookmark'):t('收藏文章','Save article');
  return `<button class="save" data-save="${a.id}" aria-label="${label}${en?' “':'《'}${esc(a.title)}${en?'”':'》'}" aria-pressed="${isSaved}" title="${label}">${icon('save')}</button>`;
}
function details(a) {
  return `<span class="meta"><span>${esc(a.category)}</span><i></i>${icon('clock')}${readTime(a)}${a.feature?`<i></i>${icon(a.icon)}${esc(a.feature)}`:''}</span>`;
}
let articles, catalogue, index;
function buildCatalogue(){
  articles=issues.map(a=>({
    ...a, ...(en?a.translation:null), categoryKey:a.category, href:'#read/'+a.id,
    imprint:t('万象','Perspectives'), src:asset(a.cover)
  }));
  const order=window.publicationOrder;
  catalogue=articles.slice().sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id));
  index=new Map(articles.map(a=>[a.id,a]));
}
const teaser=a=>a.teaser||(!en && a.id==='bench'?'住在这里，我们会慢慢认识哪些人？':a.deck);
const readTime=a=>a.minutes?a.minutes+t(' 分钟',' min read'):t('交互','Interactive');
const art=window.perspectiveArt;
// Keep short clauses together when a headline or description wraps.
function phrases(text,separator=/(?<=[，、])/){
  if(en)return esc(text);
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
  return `<button type="button" class="cover-art" data-action="cover" data-edition="${a.id}" aria-label="${t('放大封面插画','Enlarge cover illustration')}">
    <img src="${esc(large)}" width="1536" height="1024" fetchpriority="high" alt="${esc(alt)}">
    <span class="magnify">${icon('expand')}</span>
  </button>`;
}
function front(){
  const [lead,...rest]=catalogue;
  return `<article class="feature" aria-label="${t('最新文章','Latest article')}">
    <div class="featureCopy">
      <div class="featureKicker"><strong>${t('最新文章','Latest')}</strong><i></i>${esc(lead.category)} · ${readTime(lead)}</div>
      <h1><a href="${lead.href}">${phrases(lead.title)}</a></h1>
      <p>${phrases(lead.deck,/(?<=。)/)}</p>
      <div class="featureActions">
        <a class="begin" href="${lead.href}">${icon('book')}${t('开始阅读','Read the essay')}</a>
        ${bookmark(lead)}
      </div>
    </div>
    ${illustration(lead)}
  </article>
  <section class="storyList" aria-label="${t('更多文章','More articles')}">${rest.map(storyRow).join('')}</section>`;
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
  return `<div class="switch view" role="group" aria-label="${t('文章排列方式','Article layout')}">
    ${['grid','list'].map((key,i)=>`<button data-layout="${key}" title="${i?t('列表','List'):t('网格','Grid')}" aria-label="${i?t('列表','List'):t('网格','Grid')}" aria-pressed="${layout===key}">${icon(key)}</button>`).join('')}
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
  const categories=new Map([['',t('全部','All')],...catalogue.map(a=>[a.categoryKey,a.category])]);
  const rows=category?catalogue.filter(a=>a.categoryKey===category):catalogue;
  const showLead=!expanded||(!category&&layout==='list');
  main.innerHTML=`<div id="articleOptions" ${expanded?'':'hidden'}>
    <div class="filters" role="group" aria-label="${t('文章类别','Categories')}">
      ${[...categories].map(([c,label])=>`<button data-category="${esc(c)}" aria-pressed="${category===c}">${esc(label)}</button>`).join('')}
    </div>
    ${layoutTools()}
  </div>${showLead?front():articleList(rows)}`;
}
function savedPage(){
  // Display only published articles without changing earlier bookmarks.
  const rows=catalogue.filter(a=>saved.has(a.id));
  main.innerHTML=`<section class="collection">
    <div class="sectionHead"><h1>${t('我的收藏','Saved articles')}</h1>${layoutTools()}</div>
    ${rows.length?articleList(rows):`<div class="empty">${icon('save')}<h2>${t('还没有收藏','No saved articles yet')}</h2><p>${t('轻点文章旁的书签，就能在这里找到它。','Use the bookmark beside an article to save it here.')}</p><a class="start" href="#home">${t('浏览文章','Browse articles')}</a></div>`}
    <p class="local">${t('收藏保存在当前浏览器中。','Bookmarks are saved in this browser.')}</p>
  </section>`;
}

function aboutPage(){
  main.innerHTML=`<article class="aboutEssay">
    <h1>${t('关于《视角》','About Perspectives')}</h1>
    <p class="mission">${motto()}</p>
    ${en?`<p>Each essay in <em>Perspectives</em> follows a person or a group of people through a part of their daily lives. What have they come to notice over the years that the rest of us might walk right past?</p>
    <p>Take <a href="#read/bench">a park bench</a>. When we’re tired, we might look for a free seat. For a group of women who moved from Nepal to London, what made one spot such a good place to sit was that there were several other benches right beside it.</p>
    <p>Or consider <a href="#read/reminder">a wastebasket that someone forgot to empty</a>. Sociologist Allison Daminger spent five minutes wondering whether to remind her partner. To understand what was on her mind, it helps to hear what the couples she interviewed had told her about sharing the housework.</p>`:
    `<p>《视角》的每一篇文章里，我们都会跟着一个人或一群人，看看他们平时怎么生活、怎么做事。日子久了，有哪些事是他们很在意，我们却很少留意到的呢？</p>
    <p>比方说，在公园里走累了，我们大概会看看<a href="#read/bench">长椅上还有没有空位</a>。几位从尼泊尔搬到伦敦的老人很喜欢到儿童游乐场去坐，因为那里有好几张长椅挨在一起。</p>
    <p>又比方说，书桌旁的<a href="#read/reminder">垃圾桶还没倒</a>。要不要提醒伴侣一声，社会学家艾莉森·达明格想了足足五分钟。要明白她在想些什么，我们可以先听听她采访过的那些夫妻是怎么分家务的。</p>`}
    <a class="aboutHome" href="#home">${t('浏览文章','Browse essays')}</a>
  </article>`;
}

const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function block([tag,text,label,length],seen) {
  if(tag==='widget') return `<figure class="widget" data-widget="${esc(text)}"></figure>`;
  if(tag==='audio') return `<div class="player" data-label="${label}">
    <audio preload="metadata" src="${asset(text)}"></audio>
    <button aria-label="${t('播放片段','Play clip')} ${label}">${icon('play')}</button>
    <b>${t('片段','Clip')} ${label}</b>
    <input aria-label="${t('片段','Clip')} ${label} ${t('播放进度','progress')}" type="range" min="0" max="${length}" step="0.01" value="0">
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
  const label=t('片段 ','clip ')+el.dataset.label;
  const state=()=>{
    b.innerHTML=icon(audio.paused?'play':'pause');
    b.setAttribute('aria-label',(audio.paused?t('播放','Play '):t('暂停','Pause '))+label);
  };
  audio.ontimeupdate=()=>{
    slider.value=audio.currentTime;
    $('span',el).textContent=clock(audio.currentTime)+' / '+clock(+slider.max);
    slider.setAttribute('aria-valuetext',audio.currentTime.toFixed(1)+t(' 秒',' seconds'));
  };
  audio.onplay=audio.onpause=audio.onended=state;
  b.onclick=async()=>{
    if(!audio.paused){audio.pause();return;}
    for(const other of $$('audio')){
      if(other!==audio && !other.paused) {other.pause();other.currentTime=0;}
    }
    try {if(audio.ended) audio.currentTime=0; await audio.play();}
    catch(e){if(e.name!=='AbortError')notify(t('这段声音暂时无法播放，请重新打开文章。','Audio unavailable. Please reopen the article.'));}
  };
  slider.oninput=()=>audio.currentTime=+slider.value;
  cleanups.push(()=>audio.pause());
}
function fontTools(){
  const sizes=t(['小字号','中字号','大字号'],['Small text','Medium text','Large text']);
  return `<div role="group" aria-label="${t('阅读字号','Text size')}" class="switch fonts">
    ${sizes.map((txt,i)=>`<button data-font="${i}" aria-label="${txt}" aria-pressed="${size===i}">${t('字','A')}</button>`).join('')}
  </div>`;
}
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
  const contents=sections.length ? `<nav class="essaySections" aria-label="${t('篇内目录','Contents')}">${sections.map(([key,label])=>
    `<a href="${a.href}/${esc(key)}">${esc(label)}</a>`).join('')}</nav>` : '';
  main.innerHTML=`<article class="essay">
    <header class="essayHead printHead"><div class="printText">
      <div class="eyebrow"><a href="#home">${a.imprint}</a>${details(a)}</div>
      <h1>${phrases(a.title)}</h1>
      ${contents}
      <div class="byline">
        <time datetime="${a.date}">${en?new Date(a.date+'T12:00:00').toLocaleDateString('en-US',{dateStyle:'long'}):a.date.replace('-',' 年 ').replace('-',' 月 ')+' 日'}</time>
        <div class="typeTools">
          ${fontTools()}
          ${bookmark(a)}
        </div>
      </div>
    </div>${illustration(a)}</header>
    <div class="prose" data-size="${size}">${a.blocks.map(b=>block(b,seen)).join('')}</div>
    <div class="endmark" aria-hidden="true">✳</div>
    <div class="more">${issues.length>1?`<h2>${t('再读一篇','Read next')}</h2>${card(next)}`:''}<a href="#home">${t('返回首页','Back to home')}</a></div>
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
// Anchor the switch to a block of prose, not a percentage of the entire document.
function readingAnchor(){
  const blocks=$$('.essay .prose > *, .aboutEssay > *');
  const y=$('.top').getBoundingClientRect().bottom+12;
  const i=blocks.findIndex(el=>el.getBoundingClientRect().bottom>y);
  if(i<0 || scrollY===0)return null;
  const r=blocks[i].getBoundingClientRect();
  return {i,offset:Math.max(0,r.top-y),fraction:Math.max(0,(y-r.top)/r.height)};
}
function switchLanguage(){
  const anchor=readingAnchor(), oldY=scrollY;
  en=!en;
  write('language',t('zh','en'));
  $('#notice').textContent='';
  buildCatalogue();
  render(true);
  const el=anchor && $$('.essay .prose > *, .aboutEssay > *')[anchor.i];
  if(el){
    const r=el.getBoundingClientRect();
    const y=$('.top').getBoundingClientRect().bottom+12;
    window.scrollBy(0,r.top-y-anchor.offset+anchor.fraction*r.height);
  }else window.scrollTo(0,oldY);
  progress();
}
function render(switching=false){
  const expanded=switching&&browse.getAttribute('aria-expanded')==='true';
  const labels={home:'',saved:t('我的收藏','Saved articles'),about:t('关于','About')};
  if(dialog.open)dialog.close();
  if(zoom.open)zoom.close();
  let [page,id,section]=location.hash.slice(1).split('/');
  if(page==='read'&&['room-tone','forest-light'].includes(id)){
    notify(t('这篇文章已撤下。这里是本刊的其他文章。','This article is no longer available. Browse the other essays here.'));

  }
  const a=page==='read'&&index.get(id);
  // #wanxiang and #library now share the home feed, including offline.
  if(!a&&!Object.hasOwn(labels,page)){
    if(page)history.replaceState(null,'','#home');
    page='home';
  }
  const key=a?'read/'+id:page;
  setLanguage();
  if(!switching&&a?.sections&&route===key){essaySection(section);return}
  cleanups.splice(0).forEach(fn=>fn());
  route=key;
  if(!switching)category='';
  const title=a?a.title:labels[page];
  document.title=(title?title+' · ':'')+t('视角 · Perspectives','Perspectives');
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
  else if(page==='about')aboutPage();
  else if(page==='home')home(expanded);
  else savedPage();
  if(switching)return;
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
  if(a?.sections&&section)essaySection(section);
  progress();
}
const corpus=new Map();
function searchable(a){
  if(!corpus.has(a.id)){
    const source=document.createElement('template');
    const original=issues.find(item=>item.id===a.id);
    const versions=[original,original.translation].filter(Boolean);
    source.innerHTML=versions.flatMap(v=>v.blocks.map(b=>b[1])).join(' ');
    corpus.set(a.id,[...versions.flatMap(v=>[v.title,v.category,v.deck,v.teaser]),source.content.textContent].join(' ').toLowerCase().replaceAll('’',"'"));
  }
  return corpus.get(a.id);
}
function search(){
  const q=input.value.trim().toLowerCase().replaceAll('’',"'");
  const matches=catalogue.filter(a=>!q||searchable(a).includes(q));
  $('.matches').innerHTML=matches.length?matches.map(a=>`<a href="${a.href}"><span class="matchArt">${art(a).figure}</span><div>${esc(a.title)}<small>${a.imprint} · ${esc(a.category)}${a.minutes?' · '+readTime(a):''}</small></div></a>`).join(''):`<p>${t('没有找到相关内容，换个词试试。','No matching articles. Try another search.')}</p>`;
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
  if(link===languageLink && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey){
    e.preventDefault();
    switchLanguage();
    return;
  }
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
    notify((saved.has(id)?t('已收藏','Saved'):t('已取消收藏','Bookmark removed'))+(stored?'':t(' · 仅本次有效',' · This session only')));
  }
});
window.addEventListener('hashchange',()=>render());
window.addEventListener('scroll',progress,{passive:true});
window.addEventListener('resize',progress);
$('[data-action=search]').innerHTML=$('.find label').innerHTML=icon('search');
$('[data-action=close]').innerHTML=icon('close');
$('[data-nav=saved]').innerHTML=icon('save');
$('button',zoom).innerHTML=icon('close');
buildCatalogue();
render();
})();
