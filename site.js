const languageLink = document.querySelector('.language');
const alternatePage = new URL(languageLink.href);
const params = new URLSearchParams(location.search);
const requestedLanguage = params.get('lang');
for (const parameter of ['service', 'sector']) {
  const value = params.get(parameter);
  if (value) alternatePage.searchParams.set(parameter, value);
}

function syncLanguageLink() {
  alternatePage.hash = location.hash;
  languageLink.href = alternatePage.href;
}

syncLanguageLink();
window.addEventListener('hashchange', syncLanguageLink);

if (requestedLanguage === languageLink.hreflang) {
  location.replace(alternatePage.href);
} else if (location.hash === '#request' && !document.getElementById('request')) {
  const quotePage = new URL(document.querySelector('.nav-quote').href);
  for (const [parameter, value] of alternatePage.searchParams) {
    quotePage.searchParams.set(parameter, value);
  }
  location.replace(quotePage.href);
}

const sectorNav = document.querySelector('.sector-nav');
const summary = sectorNav.querySelector('summary');

document.addEventListener('click', (event) => {
  if (!sectorNav.contains(event.target)) sectorNav.open = false;
});

sectorNav.addEventListener('focusout', (event) => {
  if (event.relatedTarget && !sectorNav.contains(event.relatedTarget)) sectorNav.open = false;
});

sectorNav.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !sectorNav.open) return;
  event.preventDefault();
  sectorNav.open = false;
  summary.focus();
});
