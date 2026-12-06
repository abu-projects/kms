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
  return `<span class="ri-${name} icon${className ? ' ' + className : ''}" aria-hidden="true"></span>`;
}

function iconLabel(name, label) {
  return `<span class="icon-label">${icon(name)}<span class="icon-label-text">${escape(label)}</span></span>`;
}

function button(href, label, contextLabel = '') {
  const accessibleLabel = contextLabel ? ` aria-label="${escape(label + ' · ' + contextLabel)}"` : '';
  return `<a class="button" href="${escape(href)}"${accessibleLabel}><span>${escape(label)}</span>${icon('arrow-right-line', 'direction-arrow')}</a>`;
}

function header({ page, t, route, language, other, sector }) {
  const home = page === 'home';
  const quoteHref = page === 'contact' ? '#request'
    : route('contact', sector ? `?sector=${sector.id}#request` : '#request');
  const links = pages.map((to) => {
    if (to === 'sectors') {
      return `<details class="sector-nav${page === 'sectors' || sector ? ' is-current' : ''}">
            <summary>${iconLabel(pageIcons.sectors, t.sectors)}${icon('arrow-down-s-line', 'sector-nav-arrow')}</summary>
            <ul class="sector-nav-list">
              <li><a href="${route('sectors')}"${page === 'sectors' ? ' aria-current="page"' : ''}>${iconLabel(pageIcons.sectors, t.allSectors)}</a></li>
              ${sectors.map(({ id, [language]: sector }) => `<li><a href="${route(id)}"${id === page ? ' aria-current="page"' : ''}>${iconLabel(sectorIcons[id], sector.title)}</a></li>`).join('\n              ')}
            </ul>
          </details>`;
    }
    const href = home && to === 'home' ? '#top' : home && to === 'contact' ? '#contact' : route(to);
    return `<a href="${href}"${to === page ? ' aria-current="page"' : ''}>${iconLabel(pageIcons[to], t[to])}</a>`;
  }).join('\n          ');
  return `<header class="topbar${home ? '' : ' over-paper'}">
    <div class="header-inner">
      <a class="brand" href="${home ? '#top' : route('home')}" aria-label="KMS Investment Group">
        <span class="brand-mark" aria-hidden="true">${brandLogo}</span>
      </a>
      <div class="header-navigation">
        <nav class="main-nav" aria-label="${escape(t.nav)}">
          ${links}
        </nav>
        <div class="header-actions">
          <a class="language" href="${route(page, '', other)}" lang="${other}" hreflang="${other}" aria-label="${escape(t.language + ' · ' + t.languageLabel)}">${escape(t.language)}</a>
          <a class="nav-quote" href="${quoteHref}"><span>${escape(t.quote.title)}</span>${icon('arrow-right-up-line', 'direction-arrow')}</a>
        </div>
      </div>
      <button class="menu-toggle" type="button" aria-label="${escape(t.menu)}" aria-haspopup="dialog" aria-controls="mobile-menu" hidden>
        <span class="menu-toggle-icon" aria-hidden="true"><span></span><span></span><span></span></span>
      </button>
    </div>
  </header>
  <dialog class="mobile-menu" id="mobile-menu" aria-labelledby="mobile-menu-title">
    <div class="mobile-menu-header">
      <h2 id="mobile-menu-title">${escape(t.menu)}</h2>
      <form method="dialog">
        <button class="menu-close" type="submit" aria-label="${escape(t.closeMenu)}" autofocus>${icon('close-line')}</button>
      </form>
    </div>
    <div class="mobile-menu-content"></div>
  </dialog>`;
}

function footer({ t, page, route }) {
  const phone = company.phones[0];
  return `<footer class="footer"${page === 'home' || page === 'contact' ? '' : ' id="contact"'}>
    <div class="wrap footer-inner">
      <div class="footer-brand"><p>${escape(t.siteName)}</p><p>${escape(t.location)}</p></div>
      <nav class="footer-nav" aria-label="${escape(t.footerNav)}">
        <ul>
          ${pages.map((to) => `<li><a href="${route(to)}"${to === page ? ' aria-current="page"' : ''}>${escape(t[to])}</a></li>`).join('\n          ')}
        </ul>
      </nav>
      <div class="footer-contact">
        <ul>
          <li><a href="tel:${escape(phone.number)}" aria-label="${escape(t.call + ' · ' + phone.display)}"><bdi dir="ltr">${escape(phone.display)}</bdi></a></li>
          <li><a href="mailto:${escape(company.email)}"><bdi dir="ltr">${escape(company.email)}</bdi></a></li>
        </ul>
      </div>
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
        ${photos.map(([kind, file], index) => `<img class="shot shot-${kind}${index > 2 ? ' portal-shot' : ''}" src="${asset(file)}" alt="" fetchpriority="${index === 0 ? 'high' : index === 1 ? 'auto' : 'low'}" decoding="async">`).join('\n        ')}
        <div class="shot-shade"></div>
        <div class="pass-through"></div>
      </div>
      <div class="flight-title">
        <p class="eyebrow">${escape(t.location)}</p>
        <h1 id="flight-title"><span>${escape(t.flightTitle[0])}</span>
          <em>${escape(t.flightTitle[1])}</em></h1>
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
  return `<section class="wrap content-block about-process" aria-labelledby="process-title">
    <h2 class="section-title" id="process-title">${escape(t.processTitle)}</h2>
    <ol class="editorial-grid process">
      ${t.process.map(([title, summary]) => `<li><h3>${escape(title)}</h3><p>${escape(summary)}</p></li>`).join('\n      ')}
    </ol>
  </section>`;
}

function contactSection({ t, language, asset, page, route }) {
  const home = page === 'home';
  const heading = home ? 'h2' : 'h1';
  const channelsHeading = home ? 'h3' : 'h2';
  const image = `<div class="contact-image">
          <img src="${asset('facade.webp')}" alt="" width="1672" height="941" fetchpriority="high" decoding="async">
        </div>`;
  return `<section class="contact-section${home ? ' home-contact' : ''}" id="contact" aria-labelledby="contact-title" tabindex="-1">
    <div class="wrap contact-wrap">
      <div class="contact-heading">
        <${heading} id="contact-title">${escape(t.contact)}</${heading}>
        <p class="contact-intro">${escape(t.contactIntro)}</p>
      </div>
      <div class="contact-layout">
        ${home ? `${contactForm(t)}\n        ` : ''}<div class="contact-card">
          <${channelsHeading} class="contact-channels">${escape(t.channels)}</${channelsHeading}>
          <dl class="contact-list">
            ${company.phones.map(({ country, number, display }) => `<div>
              <dt>${iconLabel('phone-line', country[language])}</dt>
              <dd><a href="tel:${escape(number)}" aria-label="${escape(`${t.call} · ${country[language]} · ${display}`)}"><bdi dir="ltr">${escape(display)}</bdi></a></dd>
            </div>`).join('\n            ')}
            <div>
              <dt>${iconLabel('mail-line', t.email)}</dt>
              <dd><a href="mailto:${escape(company.email)}"><bdi dir="ltr">${escape(company.email)}</bdi></a></dd>
            </div>
          </dl>
          <div class="button-row contact-actions">
            <a class="text-link" href="${escape(company.whatsapp)}">${iconLabel('whatsapp-line', t.directContact)}</a>
            <a class="text-link" href="${home ? route('contact', '#request') : '#request'}">${escape(t.quote.title)}</a>
          </div>
          <section class="contact-location" aria-labelledby="contact-location-title">
            <div class="contact-location-heading">
              <${channelsHeading} id="contact-location-title">${iconLabel('map-pin-line', t.address)}</${channelsHeading}>
              <a class="text-link" href="${escape(company.map.directions)}">${escape(t.mapAction)}${icon('arrow-right-up-line', 'direction-arrow')}</a>
            </div>
            <address>${escape(company.address[language])}</address>
            <iframe class="contact-map" title="${escape(t.mapTitle)}" src="${escape(company.map.embed)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe>
          </section>
        </div>${home ? '' : `\n        ${image}`}
      </div>
    </div>
  </section>`;
}

function contactForm(t) {
  const f = t.contactForm;
  return `<section class="message-form contact-form" aria-labelledby="contact-form-title" aria-describedby="contact-form-intro">
    <h3 id="contact-form-title">${escape(f.title)}</h3>
    <p class="form-intro" id="contact-form-intro">${escape(f.intro)}</p>
    <fieldset class="message-fields" aria-labelledby="contact-form-title" disabled>
      <div class="message-field">
        <label><span>${escape(f.name)}</span><input name="name" autocomplete="name" dir="auto"></label>
      </div>
      <div class="message-field">
        <label><span>${escape(t.email)}</span><input name="email" type="email" dir="ltr" autocomplete="email"></label>
      </div>
      <div class="message-field message-details">
        <label><span>${escape(f.message)}</span><textarea name="message" dir="auto" rows="4"></textarea></label>
      </div>
    </fieldset>
    <button class="button message-submit" type="button" disabled>${iconLabel('send-plane-line', f.send)}</button>
  </section>`;
}

function fieldError(id) {
  return `<p class="field-error" id="${id}" data-field-error aria-live="polite"></p>`;
}

function quoteSection({ t, language }) {
  const q = t.quote;
  return `<section class="quote-section" id="request" aria-labelledby="request-title" tabindex="-1">
    <div class="wrap quote-layout">
      <div class="quote-copy">
        <h2 id="request-title">${escape(q.title)}</h2>
        <p id="quote-intro">${escape(q.intro)}</p>
      </div>
      <form class="message-form quote-form" method="post" aria-labelledby="request-title" data-whatsapp="${escape(company.whatsapp)}"
        data-quote-title="${escape(q.title)}" data-phone-error="${escape(q.phoneError)}"
        data-name-error="${escape(t.contactForm.nameError)}" data-details-error="${escape(q.detailsError)}"
        data-required-error="${escape(t.requiredError)}">
        <p class="form-note">${escape(t.requiredNote)}</p>
        <div class="message-fields">
          <div class="message-field">
            <label><span>${escape(q.name)}</span><input name="name" autocomplete="name" dir="auto" required minlength="2" maxlength="80" aria-describedby="quote-name-error"></label>
            ${fieldError('quote-name-error')}
          </div>
          <div class="message-field">
            <label><span>${escape(q.phone)}</span><input name="phone" type="tel" dir="ltr" autocomplete="tel" required maxlength="25" aria-describedby="quote-phone-error"></label>
            ${fieldError('quote-phone-error')}
          </div>
          <div class="message-field">
            <label><span>${escape(q.sector)}</span>
              <select name="sector" required aria-describedby="quote-sector-error">
                <option value="">${escape(q.chooseSector)}</option>
                ${sectors.map((sector) => `<option value="${sector.id}">${escape(sector[language].title)}</option>`).join('\n                ')}
              </select>
            </label>
            ${fieldError('quote-sector-error')}
          </div>
          <div class="message-field">
            <label><span>${escape(q.service)}</span>
              <select name="service" required aria-describedby="quote-service-error" data-choose-sector-first="${escape(q.chooseSectorFirst)}">
                <option value="">${escape(q.chooseService)}</option>
                ${sectors.map((sector) => `<optgroup label="${escape(sector[language].title)}" data-sector="${sector.id}">
                  ${sector[language].services.map(([title], index) => `<option value="${sector.id}-${index + 1}">${escape(title)}</option>`).join('\n                  ')}
                </optgroup>`).join('\n                  ')}
              </select>
            </label>
            ${fieldError('quote-service-error')}
          </div>
          <div class="message-field message-details">
            <label><span>${escape(q.details)}</span>
              <textarea name="details" dir="auto" rows="4" minlength="12" maxlength="800" required aria-describedby="quote-hint quote-details-error"></textarea>
            </label>
            <span class="field-hint" id="quote-hint">${escape(q.hint)}</span>
            ${fieldError('quote-details-error')}
          </div>
        </div>
        <button class="button message-submit" type="submit" disabled><span>${escape(q.prepare)}</span>${icon('arrow-right-line', 'direction-arrow')}</button>
        <div class="quote-review" hidden>
          <h3>${escape(q.review)}</h3>
          <p class="quote-preview" dir="auto"></p>
          <a class="button" target="_blank" rel="noopener noreferrer" aria-describedby="quote-intro">${iconLabel('whatsapp-line', q.send)}</a>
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
              <h4><a href="${route(id, '#' + serviceId(id, index))}"><span>${escape(title)}</span>${icon('arrow-right-line', 'direction-arrow')}</a></h4>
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
        <h2 id="about-title"><span>${escape(t.homeTitle[0])}</span> <em>${escape(t.homeTitle[1])}</em></h2>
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
      <div class="prose about-copy">
        <div><h2>${escape(t.missionTitle)}</h2><p>${escape(t.mission)}</p></div>
        <div><h2>${escape(t.visionTitle)}</h2><p>${escape(t.vision)}</p></div>
        <div><h2>${escape(t.operatingTitle)}</h2><p>${escape(t.operating)}</p></div>
      </div>
    </section>
    ${steps(t)}
    <div class="wrap">
      <div class="page-actions button-row">
        ${button(route('sectors'), t.explore)}
        <a class="text-link" href="${route('contact')}">${escape(t.contact)}</a>
      </div>
    </div>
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
      return `<li id="${key}" tabindex="-1">
        <${heading}><a class="text-link service-link" href="${route('contact', `?service=${key}#request`)}"><span>${escape(title)}</span>${icon('arrow-right-up-line', 'direction-arrow')}</a></${heading}>
        <p>${escape(description)}</p>
        ${showDetails ? `<p>${escape(details)}</p>` : ''}
      </li>`;
    }).join('\n    ')}
  </ul>`;
}

function sectorPage(c) {
  const { t, asset, language, sector, route } = c;
  const { title, intro, services, preparation } = sector[language];
  return `<main class="website inner-site" id="main-content" tabindex="-1">
    ${pageTitle(t, title, intro)}
    <div class="wrap">
      <div class="sector-detail sector-profile">
        ${sectorImage(asset, sector.image)}
        <div class="prose">${sectorServices(c, sector.id, services, 'h2', true)}</div>
      </div>
      <section class="sector-preparation prose" aria-labelledby="preparation-title">
        <h2 id="preparation-title">${escape(t.sectorPreparation)}</h2>
        <ul>
          ${preparation.map((item) => `<li>${escape(item)}</li>`).join('\n          ')}
        </ul>
      </section>
      <div class="page-actions button-row">
        ${button(route('contact', `?sector=${sector.id}#request`), t.quote.title, title)}
        <a class="text-link" href="${route('sectors', '#' + sector.id)}">${escape(t.allSectors)}</a>
      </div>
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
  ${isHome ? `<link rel="preload" href="${asset('clouds.webp')}" as="image" fetchpriority="high">` : ''}
  <link rel="stylesheet" href="${asset('remixicon.css')}">
  <link rel="stylesheet" href="${core}">
  <script src="${siteScript}" defer></script>
  ${page === 'contact' ? `<script src="${quoteScript}" type="module"></script>` : ''}
  ${isHome ? `<script src="${animation}" defer></script>` : ''}
</head>
<body id="top">
  <a class="access-link${isHome ? ' skip-flight' : ''}" href="${isHome ? '#about' : '#main-content'}">${escape(isHome ? t.skip : t.skipContent)}</a>
  ${header(c)}
  ${render(c)}
  ${footer(c)}
  <a class="back-to-top" href="#top" aria-label="${escape(t.backToTop)}">${icon('arrow-up-line')}</a>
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
