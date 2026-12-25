// Run node _tools/build.mjs after updating the template or titles.json.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read = f => fs.readFileSync(f,'utf8').replaceAll('\r','');
const write = (f,s) => fs.writeFileSync(f, s.trimEnd() + '\n');
const games = JSON.parse(read('_tools/titles.json'));
const template = read('_tools/home.html');
const origin = 'https://bhorizonstudios.com/';
const all = Object.entries(games);
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const escape = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;');
const app = key => key === 'mindolock';
const released = game => game.android || game.apple;
const button = (href, label, symbol) => `<a class="primary" href="${href}">${label} ${icon(symbol)}</a>`;
const platform = (url,label,symbol) => `<a class="platform" href="${url}" target="_blank" rel="noopener">${icon(symbol)} ${label}</a>`;
function stores(g) {
  return (g.apple ? platform('https://apps.apple.com/us/app/'+g.apple,'App Store','apple') : '') +
    (g.android ? platform('https://play.google.com/store/apps/details?id=com.bhorizonstudios.'+g.android,'Google Play','play') : '');
}
function feature(key) {
  const g = games[key];
  const words = g.name.split(' ');
  return `<p class="kicker">${released(g)?'Available now':'Coming soon'} <span>${g.genre}</span></p>
            <h1>${words[0]} <em>${words[1]}</em></h1>
            <p class="pitch">${g.pitch}</p>
            <div class="actions">${released(g)?stores(g):button(g.slug+'/','Explore game','arrow')}<button data-gallery="${key}">${icon('photos')} Gallery</button></div>`;
}
function tile([key,g],root='',wide=false) {
  return `<article class="tile${wide?' wide':''}" data-kind="${app(key)?'app':'game'}" id="p-${key}">
          <a href="${root}${g.slug}/">
            <div class="cover"><img loading="lazy" src="${root}images/games/${g.cover}.webp" alt="${g.alt}">${released(g)?'':'<span class="tag">Coming soon</span>'}</div>
            <div class="label"><h3>${g.name}</h3><p>${g.genre}</p>${icon('go')}</div>
          </a>
        </article>`;
}
const cards=all.map((entry,i)=>tile(entry,'',i<2)).join('\n        ');
write('index.html',template.replace('<!-- library -->',cards)
  .replace('<!-- feature-killcode -->',feature('killcode'))
  .replace('<!-- feature-lastshell -->',feature('lastshell')));
const catalog = {};
const urls = [origin];
for (const [key,g] of all) {
  catalog[key] = {id:key, name:g.name, slug:g.slug, shots:g.shots};
  const url = origin + g.slug + '/';
  urls.push(url);
  const title = g.name + ' — ' + g.genre + ' | BHorizon Studios';
  const hero = (key==='lastshell'?'table':g.banner);
  const image = 'images/games/'+hero+'.webp';
  for (const src of [image,...g.shots.map(([file])=>'images/'+file),'privacy/'+g.policy+'/index.html']) {
    if(!fs.existsSync(src))throw Error('Missing asset '+src);
  }
  const meta = {
    '@context':'https://schema.org','@type':app(key)?'MobileApplication':'VideoGame',
    name:g.name,description:g.pitch,url,image:origin+image,genre:g.genre,
    publisher:{'@type':'Organization',name:'BHorizon Studios',url:origin}
  };
  const header=template.slice(0,template.indexOf('  <main>'))
    .replace(/<title>[\s\S]*?<link rel="icon"/,`<title>${title}</title>
  <meta name="description" content="${escape(g.pitch)}">
  <meta name="theme-color" content="#0c0d0f">
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${escape(g.pitch)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${origin}${image}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(meta)}</script>
  <link rel="icon"`)
    .replace(/(href|src)="(images\/|fonts\/|home\.|gallery-data)/g,'$1="../$2')
    .replaceAll('href="#top"','href="../"')
    .replace('href="#lineup">Skip to games and apps','href="#preview">Skip to gallery')
    .replace(/href="#(showcase|lineup|studio|contact)"/g,'href="../#$1"')
    .replace('<body id="top">','<body id="top" class="product '+key+'">');
  const footer=template.slice(template.indexOf('  <footer>')).replace('href="privacy/"','href="../privacy/"');
  const similar=all.filter(([other])=>other!==key).slice(0,2);
  const gallery=g.shots.map(([file,alt],i)=>`<button class="preview" data-gallery="${key}" data-index="${i}" aria-label="Open image ${i+1}, ${alt}"><img loading="lazy" src="../images/${file}" alt="${alt}"></button>`).join('\n        ');
  const steps=g.steps.map(([name,desc],i)=>`<li><span>0${i+1}</span><h3>${name}</h3><p>${desc}</p></li>`).join('\n        ');
  const menu=released(g)?stores(g):button('#preview','See screenshots','arrow');
  const html=`${header}  <main>
    <section class="billboard">
      <img src="../${image}" class="stage" fetchpriority="high" alt="">
      <div class="wrap">
        <a class="return" href="../#lineup">${icon('back')} Games &amp; apps</a>
        <div class="summary">
          <p class="kicker">${released(g)?g.genre:'Coming soon'} <span>${escape(g.mode)}</span></p>
          <h1>${g.name}</h1>
          <p class="pitch">${g.pitch}</p>
          <div class="actions">${menu}</div>
        </div>
      </div>
    </section>
    <section class="wrap media" id="preview">
      <div class="section-bar"><h2>Screenshots</h2>
        <div class="pager"><button aria-label="Previous screenshots" class="circle prev">${icon('back')}</button><button aria-label="Next screenshots" class="circle next">${icon('next')}</button></div>
      </div>
      <div class="strip ${['lastshell','killcode'].includes(key)?'landscape':'portrait'}">
        ${gallery}
      </div>
    </section>
    <section class="wrap guide">
      <h2>${app(key)?'Inside the app':'How to play'}</h2>
      <ol>
        ${steps}
      </ol>
      <div class="help">
        <a href="mailto:bhorizonstudios@gmail.com?subject=${encodeURIComponent(g.name+' support')}">Contact support ${icon('go')}</a>
        <a href="../privacy/${g.policy}/">Privacy policy ${icon('go')}</a>
        <button class="share">Copy page link</button>
        <span role="status"></span>
      </div>
    </section>
    <section class="wrap more"><h2>More from BHorizon</h2><div class="grid">${similar.map(entry=>tile(entry,'../',true)).join('\n')}</div></section>
  </main>
${footer}`;
  fs.mkdirSync(g.slug,{recursive:true});
  write(g.slug+'/index.html',html);
}
write('gallery-data.js','// Generated by _tools/build.mjs\nconst catalog = '+JSON.stringify(catalog,null,2)+';');
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(url=>'  <url><loc>'+url+'</loc></url>').join('\n')+'\n</urlset>');
