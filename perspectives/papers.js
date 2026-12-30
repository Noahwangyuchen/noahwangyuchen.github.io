// Source figures and photographs retain their original legends, units and colors.
// Register an article image by its original filename stem.
const paperPlates = {}
function paperFigure(key, media, caption, n=1) {
  const [credit,url,alt,guide,w,h] = paperPlates[key]
  const src = media
  const note = caption || '<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+credit+'</a>　'+guide
  return '<figure class="paper-plate" id="fig-'+key+(n>1?'-'+n:'')+'">'+
    '<button type="button" data-plot="'+key+'" aria-haspopup="dialog" aria-label="放大原图，'+credit+'">'+
    '<img width="'+w+'" height="'+h+'" src="'+src+'" alt="'+alt+'"><span>放大原图 ↗</span></button>'+
    '<figcaption>'+note+'</figcaption></figure>'
}

{
  const dialog = document.getElementById('paperZoom')
  const img = dialog.querySelector('img')
  const frame = dialog.querySelector('.paper-scroll')
  const toggle = dialog.querySelector('[data-scale]')
  const close = dialog.querySelector('[data-close-paper]')
  const credit = dialog.querySelector('a')
  function zoom(large) {
    frame.classList.toggle('enlarged',large)
    toggle.textContent = large ? '适合窗口' : '查看细节'
    toggle.setAttribute('aria-pressed',String(large))
    frame.scrollTo(0,0)
  }
  document.addEventListener('click', e=>{
    const recall = e.target.closest('[data-recall]')
    const plot = recall ? document.getElementById('fig-'+recall.dataset.recall)?.querySelector('[data-plot]') : e.target.closest('[data-plot]')
    if (!plot) return
    const [title,url,alt] = paperPlates[plot.dataset.plot]
    dialog.dataset.plateName = plot.dataset.plot
    credit.textContent = title
    credit.href = url
    img.src = plot.querySelector('img').src
    img.alt = alt
    dialog.showModal()
    zoom(false)
    close.focus({preventScroll:true})
  })
  toggle.onclick = ()=>zoom(!frame.classList.contains('enlarged'))
  img.onclick = toggle.onclick
  close.onclick = ()=>dialog.close()
  dialog.addEventListener('click', e=>{if(e.target===dialog)dialog.close()})
  window.addEventListener('hashchange', ()=>{if(dialog.open)dialog.close()})
}
