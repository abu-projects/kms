import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { posix } from 'node:path';
import { company, locale, sectors } from './content.mjs';

const pages = ['home', 'about', 'sectors', 'contact'];
const languages = ['ar', 'en'];
const pageIcons = {
  home: 'home-4-line',
  about: 'information-line',
  sectors: 'building-2-line',
  contact: 'contacts-line',
};
const sectorIcons = {
  investment: 'line-chart-line',
  construction: 'building-line',
  engineering: 'ruler-2-line',
  trade: 'ship-2-line',
};
const brandLogo = (await readFile(new URL('assets/logo.svg', import.meta.url), 'utf8')).trim();
const slug = {
  home: '', about: 'about', sectors: 'sectors', contact: 'contact',
  ...Object.fromEntries(sectors.map(({ id }) => [id, 'sectors/' + id])),
};
const directories = (page, language) => [language === 'en' ? 'en' : '', slug[page]].filter(Boolean).join('/');
const serviceId = (id, index) => id + '-' + (index + 1);
const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

function context(page, language) {
  const directory = directories(page, language);
  const other = language === 'ar' ? 'en' : 'ar';
  const relative = (target) => posix.relative(directory || '.', target || '.') || '.';
  const route = (to, suffix = '', lang = language) => relative(directories(to, lang)) + '/' + suffix;
  const asset = (file) => relative('assets/' + file);
  const sector = sectors.find(({ id }) => id === page);
  return { page, sector, language, other, directory, route, asset, t: locale[language] };
}

function icon(name, className = '') {
  return `<span class="ri-${name}${className ? ' ' + className : ''}" aria-hidden="true"></span>`;
}

function iconLabel(name, label) {
  return `<span class="icon-label">${icon(name)}<span>${escape(label)}</span></span>`;
}

function button(href, label, contextLabel = '') {
  const accessibleLabel = contextLabel ? ` aria-label="${escape(label + ' · ' + contextLabel)}"` : '';
  return `<a class="button" href="${escape(href)}"${accessibleLabel}><span>${escape(label)}</span>${icon('arrow-right-line', 'direction-arrow')}</a>`;
}

function header({ page, t, route, language, other }) {
  const home = page === 'home';
  const links = pages.map((to) => {
    if (to === 'sectors') {
      return `<details class="sector-nav">
          <summary>${iconLabel(pageIcons.sectors, t.sectors)}${icon('arrow-down-s-line', 'sector-nav-arrow')}</summary>
          <ul class="sector-nav-list">
            ${sectors.map(({ id, [language]: sector }) => `<li><a href="${route(id)}"${id === page ? ' aria-current="page"' : ''}>${iconLabel(sectorIcons[id], sector.title)}</a></li>`).join('\n            ')}
          </ul>
        </details>`;
    }
    const href = home && to === 'home' ? '#top' : home && to === 'contact' ? '#contact' : route(to);
    return `<a href="${href}"${to === page ? ' aria-current="page"' : ''}>${iconLabel(pageIcons[to], t[to])}</a>`;
  }).join('\n        ');
  return `<header class="topbar${home ? '' : ' over-paper'}">
    <div class="header-inner">
      <a class="brand" href="${home ? '#top' : route('home')}" aria-label="KMS Investment Group">
        <span class="brand-mark" aria-hidden="true">${brandLogo}</span>
      </a>
      <nav class="main-nav" aria-label="${escape(t.nav)}">
        ${links}
      </nav>
      <div class="header-actions">
        <a class="language" href="${route(page, '', other)}" lang="${other}" hreflang="${other}" aria-label="${escape(t.languageLabel)}">${escape(t.language)}</a>
        <a class="nav-quote" href="${page === 'contact' ? '#request' : route('contact', '#request')}"><span>${escape(t.quote.title)}</span>${icon('arrow-right-up-line', 'direction-arrow')}</a>
      </div>
    </div>
  </header>`;
}

function footer({ t, page, route }) {
  return `<footer class="footer"${page === 'home' || page === 'contact' ? '' : ' id="contact"'}>
    <div class="wrap footer-inner">
      <div><p class="eyebrow">${escape(t.siteName)}</p><p>${escape(t.location)}</p></div>
      <a href="${page === 'home' ? '#top' : route('home')}">${iconLabel('arrow-up-line', t.replay)}</a>
    </div>
  </footer>`;
}

function flight({ t, asset, language, route }) {
  const photos = [
    ['sky', 'clouds.webp'],
    ['city', 'city.webp', 'engineering', 0],
    ['building', 'facade.webp', 'construction', 0],
    ['lobby', 'lobby.webp', 'engineering', 2],
    ['office', 'brokerage.webp', 'investment', 1],
    ['harbor', 'harbor.webp', 'trade', 0],
  ];
  const scenes = photos.slice(1).map(([, , id, serviceIndex]) => {
    const sector = sectors.find((sector) => sector.id === id)[language];
    return `<div class="scene-caption" hidden>
        <p class="eyebrow">${escape(sector.title)}</p>
        <h2>${escape(sector.services[serviceIndex][0])}</h2>
        ${button(route(id, '#' + serviceId(id, serviceIndex)), t.sectorDetails, sector.services[serviceIndex][0])}
      </div>`;
  });
  return `<section class="flight" aria-labelledby="flight-title">
    <div class="flight-stage">
      <div class="scenery" aria-hidden="true">
        ${photos.map(([kind, file], index) => `<img class="shot shot-${kind}${index > 2 ? ' portal-shot' : ''}" src="${asset(file)}" alt=""${index === 0 ? ' fetchpriority="high"' : index > 2 ? ' fetchpriority="low"' : ''} decoding="async">`).join('\n        ')}
        <div class="shot-shade"></div>
        <div class="pass-through"></div>
      </div>
      <div class="flight-title">
        <p class="eyebrow">${escape(t.location)}</p>
        <h1 id="flight-title"><span>${escape(t.flightTitle[0])}</span><em>${escape(t.flightTitle[1])}</em></h1>
        <div class="flight-explore">${button('#sectors', t.explore)}</div>
      </div>
      ${scenes.join('\n      ')}
      <div class="flight-controls">
        <div class="progress-line" aria-hidden="true"></div>
        <button class="descend" type="button" data-start="${escape(t.descend)}" data-continue="${escape(t.continueFlight)}" data-finish="${escape(t.finishFlight)}">
          <span class="descend-mouse" aria-hidden="true"></span>
          <span class="descend-label">${escape(t.descend)}</span>
        </button>
        <div class="progress-line" aria-hidden="true"></div>
      </div>
    </div>
  </section>`;
}

function steps(t) {
  return `<section class="wrap content-block" aria-labelledby="process-title">
    <h2 class="section-title" id="process-title">${escape(t.processTitle)}</h2>
    <ol class="editorial-grid process">
      ${t.process.map(([title, summary]) => `<li><h3>${escape(title)}</h3><p>${escape(summary)}</p></li>`).join('\n      ')}
    </ol>
  </section>`;
}

function contactSection({ t, language, asset, page }) {
  const home = page === 'home';
  const heading = home ? 'h2' : 'h1';
  const channelsHeading = home ? 'h3' : 'h2';
  return `<section class="contact-section${home ? ' home-contact' : ''}" id="contact" aria-labelledby="contact-title" tabindex="-1">
    <div class="wrap contact-wrap">
      <div class="contact-heading">
        <p class="contact-brand">${escape(t.siteName)}</p>
        <${heading} id="contact-title">${escape(t.contact)}</${heading}>
        <p class="contact-intro">${escape(t.contactIntro)}</p>
      </div>
      <div class="contact-layout">
        <div class="contact-details">
          <${channelsHeading} class="contact-channels">${escape(t.channels)}</${channelsHeading}>
          <dl class="contact-list">
            <div>
              <dt>${icon('phone-fill')}<span>${escape(t.call)}</span></dt>
              <dd>${company.phones.map(({ country, number, display }) => `<a href="tel:${escape(number)}" aria-label="${escape(`${t.call} · ${country[language]} · ${display}`)}"><bdi dir="ltr">${escape(display)}</bdi></a>`).join('')}</dd>
            </div>
            <div>
              <dt>${icon('mail-line')}<span>${escape(t.email)}</span></dt>
              <dd><a href="mailto:${escape(company.email)}" dir="ltr">${escape(company.email)}</a></dd>
            </div>
            <div>
              <dt>${icon('map-pin-fill')}<span>${escape(t.address)}</span></dt>
              <dd><a href="${escape(company.map)}">${escape(company.address[language])}</a></dd>
            </div>
          </dl>
          <div class="contact-actions">
            ${button(company.whatsapp, t.directContact)}
          </div>
        </div>
        ${home ? contactForm(t) : `<div class="contact-image">
          <img src="${asset('facade.webp')}" alt="" width="1672" height="941" fetchpriority="high" decoding="async">
        </div>`}
      </div>
    </div>
  </section>`;
}

function contactForm(t) {
  const f = t.contactForm;
  return `<form class="message-form contact-form" method="post" aria-labelledby="contact-form-title"
    data-whatsapp="${escape(company.whatsapp)}" data-text-error="${escape(f.textError)}">
    <h3 id="contact-form-title">${escape(f.title)}</h3>
    <div class="message-fields">
      <label><span>${escape(f.name)}</span><input name="name" autocomplete="name" required minlength="2" maxlength="80"></label>
      <label><span>${escape(t.email)}</span><input name="email" type="email" dir="ltr" autocomplete="email" required maxlength="254"></label>
      <label class="message-details"><span>${escape(f.message)}</span><textarea name="message" rows="5" required minlength="10" maxlength="800"></textarea></label>
    </div>
    <button class="button message-submit" type="submit" disabled>${escape(f.send)} ${icon('whatsapp-line')}</button>
    <noscript><p class="contact-form-fallback"><a class="text-link" href="${escape(company.whatsapp)}">${escape(t.directContact)}</a></p></noscript>
  </form>`;
}

function quoteSection({ t, language }) {
  const q = t.quote;
  return `<section class="quote-section" id="request" aria-labelledby="request-title" tabindex="-1">
    <div class="wrap quote-layout">
      <div class="quote-copy">
        <h2 id="request-title">${escape(q.title)}</h2>
        <p>${escape(q.intro)}</p>
      </div>
      <form class="message-form quote-form" method="post" data-whatsapp="${escape(company.whatsapp)}"
        data-quote-title="${escape(q.title)}" data-phone-error="${escape(q.phoneError)}" data-text-error="${escape(q.textError)}">
        <div class="message-fields">
          <label><span>${escape(q.name)}</span><input name="name" autocomplete="name" required minlength="2" maxlength="80"></label>
          <label><span>${escape(q.phone)}</span><input name="phone" type="tel" dir="ltr" autocomplete="tel" required maxlength="25"></label>
          <label><span>${escape(q.sector)}</span>
            <select name="sector" required>
              <option value="">${escape(q.chooseSector)}</option>
              ${sectors.map((sector) => `<option value="${sector.id}">${escape(sector[language].title)}</option>`).join('\n              ')}
            </select>
          </label>
          <label><span>${escape(q.service)}</span>
            <select name="service" required>
              <option value="">${escape(q.chooseService)}</option>
              ${sectors.map((sector) => `<optgroup label="${escape(sector[language].title)}" data-sector="${sector.id}">
                ${sector[language].services.map(([title], index) => `<option value="${sector.id}-${index + 1}">${escape(title)}</option>`).join('\n                ')}
              </optgroup>`).join('\n              ')}
            </select>
          </label>
          <label class="message-details"><span>${escape(q.details)}</span>
            <textarea name="details" rows="4" minlength="12" maxlength="800" required aria-describedby="quote-hint"></textarea>
            <span class="field-hint" id="quote-hint">${escape(q.hint)}</span>
          </label>
        </div>
        <button class="button message-submit" type="submit" disabled>${escape(q.prepare)} ${icon('arrow-right-line', 'direction-arrow')}</button>
        <div class="quote-review" hidden>
          <h3>${escape(q.review)}</h3>
          <p class="quote-preview" dir="auto"></p>
          <a class="button" target="_blank" rel="noopener noreferrer" aria-describedby="quote-hint">${escape(q.send)} ${icon('whatsapp-line')}</a>
        </div>
        <noscript><p><a class="text-link" href="${company.whatsapp}">${escape(q.offline)}</a></p></noscript>
      </form>
    </div>
  </section>`;
}

function homeServices({ t, route, language, asset }) {
  return `<section class="services-story" id="sectors" aria-labelledby="sectors-title" tabindex="-1">
    <div class="wrap services-heading">
      <h2 id="sectors-title">${escape(t.homeSectorsTitle)}</h2>
      <nav class="service-index" aria-labelledby="sectors-title">
        ${sectors.map(({ id, [language]: sector }) => `<a href="#service-${id}">${iconLabel(sectorIcons[id], sector.title)}</a>`).join('\n        ')}
      </nav>
    </div>
    ${sectors.map(({ id, image, [language]: sector }) => `<section class="service-chapter" id="service-${id}" aria-labelledby="home-${id}-title">
        ${sectorImage(asset, image, 'chapter-image')}
        <div class="chapter-copy">
          <h3 id="home-${id}-title">${escape(sector.title)}</h3>
          <p>${escape(sector.intro)}</p>
          <ul class="chapter-services">
            ${sector.services.map(([title, description], index) => `<li>
              <h4><a href="${route(id, '#' + serviceId(id, index))}">${escape(title)} ${icon('arrow-right-line', 'direction-arrow')}</a></h4>
              <p>${escape(description)}</p>
            </li>`).join('\n            ')}
          </ul>
          ${button(route(id), t.sectorDetails, sector.title)}
        </div>
      </section>`).join('\n    ')}
  </section>`;
}

function home(c) {
  const { t, route, asset } = c;
  return `${flight(c)}
  <main class="website">
    <section class="intro wrap" id="about" aria-labelledby="about-title" tabindex="-1">
      <div class="intro-copy">
        <p class="eyebrow">${escape(t.siteName)}</p>
        <h2 id="about-title"><span>${escape(t.homeTitle[0])}</span><em>${escape(t.homeTitle[1])}</em></h2>
        <p class="summary">${escape(t.homeIntro)}</p>
        <div class="button-row">${button('#sectors', t.explore)}<a class="text-link" href="${route('about')}">${escape(t.moreAbout)}</a></div>
      </div>
      <div class="architecture">
        <img src="${asset('entrance.webp')}" alt="${escape(t.imageAlt)}" width="1122" height="1402">
      </div>
    </section>
    ${homeServices(c)}
    ${contactSection(c)}
  </main>`;
}

function pageTitle(t, title, summary) {
  return `<section class="page-title wrap"><p class="eyebrow">${escape(t.siteName)}</p>
    <h1>${escape(title)}</h1><p class="section-lead">${escape(summary)}</p>
  </section>`;
}

function about(c) {
  const { t, asset, route } = c;
  return `<main class="website inner-site" id="main-content" tabindex="-1">
    ${pageTitle(t, t.about, t.aboutIntro)}
    <section class="wrap about-feature content-block" aria-label="${escape(t.about)}">
      <div class="architecture"><img src="${asset('entrance.webp')}" alt="${escape(t.imageAlt)}" width="1122" height="1402"></div>
      <div class="prose">
        <h2>${escape(t.missionTitle)}</h2><p>${escape(t.mission)}</p>
        <h2>${escape(t.visionTitle)}</h2><p>${escape(t.vision)}</p>
        <h2>${escape(t.operatingTitle)}</h2><p>${escape(t.operating)}</p>
        ${button(route('sectors'), t.explore)}
      </div>
    </section>
    ${steps(t)}
  </main>`;
}

function sectorOverview(c) {
  const { t, asset, language, route } = c;
  return `<main class="website inner-site" id="main-content" tabindex="-1">
    ${pageTitle(t, t.sectors, t.sectorsIntro)}
    <div class="wrap">
      <nav class="jump-links" aria-label="${escape(t.sectors)}">
        ${sectors.map(({ id, [language]: sector }) => `<a href="#${id}">${iconLabel(sectorIcons[id], sector.title)}</a>`).join('\n        ')}
      </nav>
      ${sectors.map(({ id, image, [language]: sector }) => `<section class="sector-detail" id="${id}" aria-labelledby="${id}-title">
        ${sectorImage(asset, image)}
        <div class="prose">
          <h2 id="${id}-title">${escape(sector.title)}</h2>
          <p>${escape(sector.intro)}</p>
          ${sectorServices(c, id, sector.services, 'h3')}
          ${button(route(id), t.sectorDetails, sector.title)}
        </div>
      </section>`).join('\n      ')}
    </div>
  </main>`;
}

function sectorImage(asset, image, className = 'sector-image') {
  return `<div class="${className}"><img src="${asset(image)}" alt="" width="1600" height="900" loading="lazy" decoding="async"></div>`;
}

function sectorServices({ t, route }, id, services, heading, showDetails = false) {
  return `<ul class="service-list" aria-label="${escape(t.services)}">
    ${services.map(([title, description, details], index) => {
      const key = serviceId(id, index);
      return `<li id="${key}">
        <${heading}><a class="text-link" href="${route('contact', `?service=${key}#request`)}">${escape(title)} ${icon('arrow-right-up-line', 'direction-arrow')}</a></${heading}>
        <p>${escape(description)}</p>
        ${showDetails ? `<p>${escape(details)}</p>` : ''}
      </li>`;
    }).join('\n    ')}
  </ul>`;
}

function sectorPage(c) {
  const { t, asset, language, sector } = c;
  const { title, intro, services, preparation } = sector[language];
  return `<main class="website inner-site" id="main-content" tabindex="-1">
    ${pageTitle(t, title, intro)}
    <div class="wrap">
      <div class="sector-detail">
        ${sectorImage(asset, sector.image)}
        <div class="prose">${sectorServices(c, sector.id, services, 'h2', true)}</div>
      </div>
      <section class="sector-preparation prose" aria-labelledby="preparation-title">
        <h2 id="preparation-title">${escape(t.sectorPreparation)}</h2>
        <ul>
          ${preparation.map((item) => `<li>${escape(item)}</li>`).join('\n          ')}
        </ul>
      </section>
    </div>
  </main>`;
}

function contact(c) {
  return `<main class="website inner-site" id="main-content" tabindex="-1">
    ${contactSection(c)}
    ${quoteSection(c)}
  </main>`;
}

const renderers = { home, about, sectors: sectorOverview, contact };
function pageHtml(c) {
  const { asset, page, sector, language, t, other, route } = c;
  const isHome = page === 'home';
  const title = isHome ? `${t.siteName} | ${t.homeTitle.join(' ')}` : `${sector ? sector[language].title : t[page]} | ${t.siteName}`;
  const meta = sector ? sector[language].intro : t[page + 'Intro'];
  const render = sector ? sectorPage : renderers[page];
  const core = posix.relative(c.directory || '.', 'styles.css');
  const siteScript = posix.relative(c.directory || '.', 'site.js');
  const animation = posix.relative(c.directory || '.', 'experience.js');
  const quoteScript = posix.relative(c.directory || '.', 'quote.js');
  const contactScript = posix.relative(c.directory || '.', 'contact.js');
  return `<!doctype html>
<html lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#001b3f">
  <meta name="description" content="${escape(meta)}">
  <title>${escape(title)}</title>
  <link rel="alternate" hreflang="${other}" href="${route(page, '', other)}">
  <link rel="icon" href="${asset('kms-logo.png')}" type="image/png">
  ${isHome ? `<link rel="preload" href="${asset('clouds.webp')}" as="image">
  <link rel="preload" href="${asset('entrance.webp')}" as="image" fetchpriority="low">` : ''}
  <link rel="stylesheet" href="${asset('remixicon.css')}">
  <link rel="stylesheet" href="${core}">
  <script src="${siteScript}" defer></script>
  ${page === 'contact' ? `<script src="${quoteScript}" defer></script>` : ''}
  ${isHome ? `<script src="${contactScript}" defer></script>
  <script src="${animation}" defer></script>` : ''}
</head>
<body id="top">
  <a class="access-link" href="${isHome ? '#about' : '#main-content'}">${escape(isHome ? t.skip : t.skipContent)}</a>
  ${header(c)}
  ${render(c)}
  ${footer(c)}
</body>
</html>
`;
}

for (const language of languages) {
  for (const page of [...pages, ...sectors.map(({ id }) => id)]) {
    const c = context(page, language);
    const destination = new URL((c.directory ? c.directory + '/' : '') + 'index.html', import.meta.url);
    if (c.directory) await mkdir(new URL('./', destination), { recursive: true });
    await writeFile(destination, pageHtml(c));
  }
}
