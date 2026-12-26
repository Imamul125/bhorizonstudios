// Run node _tools/build.mjs after updating the template or titles.json.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read = f => fs.readFileSync(f,'utf8').replaceAll('\r','');
const write = (f,s) => fs.writeFileSync(f, s.replace(/[ \t]+$/gm,'').trimEnd() + '\n');
const games = JSON.parse(read('_tools/titles.json'));
const template = read('_tools/home.html');
const origin = 'https://bhorizonstudios.com/';
const all = Object.entries(games);
const icon = name => `<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const escape = value => value.replaceAll('&','&amp;').replaceAll('"','&quot;');
const app = key => games[key].kind === 'app';
const released = game => game.android || game.apple;
const button = (href, label, symbol) => `<a class="primary" href="${href}">${label} ${icon(symbol)}</a>`;
const platform = (url,label,symbol) => `<a class="platform" href="${url}" target="_blank" rel="noopener">${icon(symbol)} ${label}</a>`;
function stores(g) {
  return (g.apple ? platform('https://apps.apple.com/'+(g.country || 'us')+'/app/'+g.apple,'App Store','apple') : '') +
    (g.android ? platform('https://play.google.com/store/apps/details?id=com.bhorizonstudios.'+g.android,'Google Play','play') : '');
}
function feature(key) {
  const g = games[key];
  const words = g.name.split(' ');
  return `<p class="kicker">${released(g)?'Available now':'Coming soon'} <span>${escape(g.genre)}</span></p>
            <h1>${words[0]} <em>${words[1]}</em></h1>
            <p class="pitch">${g.pitch}</p>
            <div class="actions">${released(g)?stores(g):button(g.slug+'/','Explore game','arrow')}<button data-gallery="${key}">${icon('photos')} Gallery</button></div>`;
}
const thumb = file => file.startsWith('releases/') ? file.replace('.webp','-sm.webp') : file;
const pair = {qiyamo:[2,1], rowtrail:[0,1], mindolock:[1,0]};
function screens(key,g,root) {
  return `<div class="devices" aria-hidden="true">${pair[key].map(i=>`<img class="device" src="${root}images/${thumb(g.shots[i][0])}" alt="" loading="lazy">`).join('')}</div>`;
}
function tile([key,g],root='') {
  const art=app(key)?screens(key,g,root):`<img loading="lazy" src="${root}images/games/${g.cover}.webp" alt="${g.alt}">`;
  return `<article class="tile ${key}" data-kind="${app(key)?'app':'game'}">
          <a href="${root}${g.slug}/">
            <div class="cover">${art}${released(g)?'':'<span class="tag">Coming soon</span>'}</div>
            <div class="label"><h3>${escape(g.name)}</h3><p>${escape(g.genre)}</p>${icon('go')}</div>
          </a>
        </article>`;
}
const cards = group => all.filter(([key])=>app(key)===group).map(entry=>tile(entry)).join('\n        ');
write('index.html',template.replace('<!-- games -->',cards(false)).replace('<!-- apps -->',cards(true))
  .replace('<!-- feature-killcode -->',feature('killcode'))
  .replace('<!-- feature-lastshell -->',feature('lastshell')));
const catalog = {};
const urls = [origin];
for (const [key,g] of all) {
  catalog[key] = {id:key, name:g.name, slug:g.slug, shots:g.shots};
  const url = origin + g.slug + '/';
  urls.push(url);
  const title = escape(g.name) + ' — ' + escape(g.genre) + ' | BHorizon Studios';
  const hero = key==='lastshell'?'table':g.banner;
  const image = app(key) ? 'images/'+g.shots[0][0] : 'images/games/'+hero+'.webp';
  const group = app(key)?'apps':'games';
  for (const src of [image,...g.shots.map(([file])=>'images/'+thumb(file)),...g.shots.map(([file])=>'images/'+file),'privacy/'+g.policy+'/index.html']) {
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
    .replace('href="#games">Skip to games and apps','href="#preview">Skip to gallery')
    .replace(/href="#(showcase|games|apps|studio|contact)"/g,'href="../#$1"')
    .replace('<body id="top">','<body id="top" class="product '+group+' '+key+'">');
  const footer=template.slice(template.indexOf('  <footer>')).replace('href="privacy/"','href="../privacy/"');
  const similar=all.filter(([other])=>other!==key && app(other)===app(key)).slice(0,2);
  const gallery=g.shots.map(([file,alt],i)=>`<button class="preview" data-gallery="${key}" data-index="${i}" aria-label="Open image ${i+1}, ${alt}"><img loading="lazy" src="../images/${thumb(file)}" alt="${alt}"></button>`).join('\n        ');
  const steps=g.steps.map(([name,desc],i)=>`<li><span>0${i+1}</span><h3>${name}</h3><p>${desc}</p></li>`).join('\n        ');
  const facts = g.facts.map(([label,value])=>`<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('\n        ');
  const topics = g.topics.map(([label,copy,num],i)=>{
    const [file,alt] = g.shots[num-1];
    return `<div class="chapter">
            <h3><button type="button" aria-controls="topic-${i}" aria-expanded="${i===0}" data-shot="${num-1}" data-src="../images/${thumb(file)}" data-alt="${escape(alt)}"><span>0${i+1}</span>${escape(label)}</button></h3>
            <p id="topic-${i}">${escape(copy)}</p>
          </div>`;
  }).join('\n          ');
  const first = g.topics[0][2]-1;
  const [initial,caption] = g.shots[first];
  const questions = g.faq.map(([question,answer])=>`<details><summary>${escape(question)}</summary><p>${escape(answer)}</p></details>`).join('\n        ');
  const menu=released(g)?stores(g):button('#preview','See screenshots','arrow');
  const html=`${header}  <main>
    <section class="billboard">
      ${app(key)?screens(key,g,'../'):`<img src="../${image}" class="stage" fetchpriority="high" alt="">`}
      <div class="wrap">
        <a class="return" href="../#${group}">${icon('back')} ${app(key)?'Apps':'Games'}</a>
        <div class="summary">
          <p class="kicker">${released(g)?escape(g.genre):'Coming soon'} <span>${escape(g.mode)}</span></p>
          <h1>${g.name}</h1>
          <p class="pitch">${g.pitch}</p>
          <div class="actions">${menu}</div>
        </div>
      </div>
    </section>
    <dl class="wrap facts">
        ${facts}
    </dl>
    <section class="wrap overview" aria-labelledby="overview-heading">
      <div class="overview-copy">
        <p class="kicker">Explore ${escape(g.name)}</p>
        <h2 id="overview-heading">${escape(g.headline)}</h2>
        <p>${escape(g.about)}</p>
        <div class="chapters">
          ${topics}
        </div>
      </div>
      <button class="illustration ${['lastshell','killcode'].includes(key)?'land-art':'tall-art'}" data-gallery="${key}" data-index="${first}" aria-label="Enlarge ${escape(caption)}">
        <img loading="lazy" src="../images/${thumb(initial)}" alt="${escape(caption)}">
        ${icon('go')}
      </button>
    </section>
    <section class="wrap media" id="preview">
      <div class="section-bar"><h2>Screenshots</h2>
        <div class="pager"><button aria-label="Previous screenshots" class="circle prev">${icon('back')}</button><button aria-label="Next screenshots" class="circle next">${icon('next')}</button></div>
      </div>
      <div class="strip ${['lastshell','killcode'].includes(key)?'landscape':'portrait'}">
        ${gallery}
      </div>
    </section>
    <section class="wrap guide" id="guide">
      <h2>${app(key)?'Inside the app':'How to play'}</h2>
      <ol>
        ${steps}
      </ol>
    </section>
    <section class="wrap questions">
      <h2>Common questions</h2>
      <div>
        ${questions}
      </div>
      <div class="help">
        <a href="mailto:support@bhorizonstudios.com?subject=${encodeURIComponent(g.name+' support')}">Contact support ${icon('go')}</a>
        <a href="../privacy/${g.policy}/">Privacy policy ${icon('go')}</a>
        ${key==='lastshell'?`<a href="../privacy/last-shell/delete-account/">Delete account ${icon('go')}</a>
        <a href="../licences/last-shell/">Licences ${icon('go')}</a>`:''}
        <button class="share">Copy page link</button>
        <span role="status"></span>
      </div>
    </section>
    <section class="wrap more"><h2>More ${group}</h2><div class="grid">${similar.map(entry=>tile(entry,'../')).join('\n')}</div></section>
  </main>
${footer}`;
  fs.mkdirSync(g.slug,{recursive:true});
  write(g.slug+'/index.html',html);
}
write('gallery-data.js','// Generated by _tools/build.mjs\nconst catalog = '+JSON.stringify(catalog,null,2)+';');
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(url=>'  <url><loc>'+url+'</loc></url>').join('\n')+'\n</urlset>');

// Share the studio navigation without rewriting the policy articles.
for (const folder of ['privacy','licences']) for (const path of fs.readdirSync(folder,{recursive:true})) {
  if (!path.endsWith('index.html')) continue;
  const file = folder + '/' + path.replaceAll('\\','/');
  const root = '../'.repeat(file.split('/').length - 1);
  const page = read(file);
  const main = page.match(/<main\b[\s\S]*?<\/main>/)?.[0];
  if (!main) throw Error('Missing policy content in ' + file);
  const header = template.slice(template.indexOf('<body'),template.indexOf('  <main>'))
    .replace('<body id="top">','<body id="top" class="privacy">')
    .replace('href="#games">Skip to games and apps','href="#policy">Skip to content')
    .replace('href="#top"','href="' + root + '"')
    .replace(/href="#(showcase|games|apps|studio|contact)"/g,'href="' + root + '#$1"')
    .replace('src="images/','src="' + root + 'images/');
  const footer = template.slice(template.indexOf('  <footer>'),template.indexOf('  <dialog'))
    .replace('href="privacy/"','href="' + root + 'privacy/"');
  const assets = template.match(/<link rel="stylesheet" href="home\.css[^>]+>|<script defer src="home\.js[^<]+<\/script>/g)
    .map(tag => tag.replace('"home.', '"' + root + 'home.')).join('\n    ');
  const head = page.slice(0,page.indexOf('    <meta name="theme-color"'));
  if (!head || head.includes('</head>')) throw Error('Missing theme metadata in ' + file);
  const output = head + '    <meta name="theme-color" content="#0b0c0e">\n' +
    '    <meta name="color-scheme" content="dark">\n' +
    '    <link rel="icon" href="' + root + 'images/bh.svg" type="image/svg+xml">\n    ' + assets +
    '\n    <link rel="stylesheet" href="' + root + 'privacy/policy.css?v=5">\n</head>\n' +
    header + '  ' + main + '\n' + footer + '</body>\n</html>\n';
  if (page !== output) fs.writeFileSync(file,output);
}
