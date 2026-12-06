const languageLink = document.querySelector('.language');
const alternatePage = new URL(languageLink.href);
const params = new URLSearchParams(location.search);
const requestedLanguage = params.get('lang');
const requestedService = params.get('service');
if (requestedService) alternatePage.searchParams.set('service', requestedService);

function syncLanguageLink() {
  alternatePage.hash = location.hash;
  languageLink.href = alternatePage.href;
}

syncLanguageLink();
window.addEventListener('hashchange', syncLanguageLink);

if (requestedLanguage === languageLink.hreflang) {
  location.replace(alternatePage.href);
} else if (location.hash === '#request' && !document.getElementById('request')) {
  location.replace(document.querySelector('.nav-quote').href);
}

const sectorNav = document.querySelector('.sector-nav');

document.addEventListener('click', (event) => {
  if (!sectorNav.contains(event.target)) sectorNav.open = false;
});

sectorNav.addEventListener('focusout', (event) => {
  if (event.relatedTarget && !sectorNav.contains(event.relatedTarget)) sectorNav.open = false;
});

sectorNav.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !sectorNav.open) return;
  sectorNav.open = false;
  sectorNav.querySelector('summary').focus();
});
