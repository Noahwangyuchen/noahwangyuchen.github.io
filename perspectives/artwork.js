/* Perspectives · covers in publication order, newest first.
 * Each small plate is a web export of its article's full illustration. */
(() => {
  'use strict';
  const plates = new Map([
    ['apply',        {tone:'#245837', alt:'一只墨绿色闹钟立在一叠申请表上，一架红色纸飞机从旁边飞过'}],
    ['reminder',     {tone:'#125274', alt:'一根红线从蓝色废纸篓的边沿牵到一只手的食指上，系成一个蝴蝶结'}],
    ['bench',        {tone:'#a01751', alt:'莓红色木条长椅上搁着一杯热茶，另一头的椅背上停着一只麻雀'}],
  ]);
  const pen = 'xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"';

  const icons = {
    apply:'<path d="M2.5 10.5 21 3l-6.7 18-3.9-7-7.9-3.5ZM10.4 14 21 3"/>',
    reminder:'<ellipse cx="12" cy="6" rx="8.5" ry="2.8"/><path d="M3.5 6 6 19.2c.5 2.7 11.5 2.7 12 0L20.5 6M8 9l1.3 9m6.7-9-1.3 9M12 9v10"/>',
    bench:'<path d="M4 10V5h16v5H4Zm2 0v4m12-4v4M3 14h18v3H3zM6 17l-1 3m13-3 1 3"/>',
  };

  window.publicationOrder = [...plates.keys()];
  window.perspectiveArt = item => {
    const key=item.id, plate=plates.get(key);
    const symbol=icons[item.artKey || key] || icons.bench;
    const icon=`<svg ${pen} viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">${symbol}</svg>`;
    const thumb=`plates/${key}-sm.webp`;
    const src=plate ? (window.inlineAssets?.[thumb] || thumb) : item.src;
    return {
      icon, tone:plate?.tone || 'var(--accent)', alt:item.alt || plate?.alt || item.title,
      large:window.inlineAssets ? item.src : (plate?.lead || item.src),
      figure:`<img data-edition="${key}" src="${src}" alt="" width="540" height="360" decoding="async" loading="lazy">`
    };
  };
})();
