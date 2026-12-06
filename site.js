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
const mobileMenu = document.querySelector('.mobile-menu');

document.addEventListener('click', (event) => {
  if (!mobileMenu.open && !sectorNav.contains(event.target)) sectorNav.open = false;
});

sectorNav.addEventListener('focusout', (event) => {
  if (!mobileMenu.open && event.relatedTarget && !sectorNav.contains(event.relatedTarget)) sectorNav.open = false;
});

sectorNav.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !sectorNav.open || mobileMenu.open) return;
  event.preventDefault();
  sectorNav.open = false;
  summary.focus();
});

if (typeof mobileMenu.showModal === 'function') {
  const toggle = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.header-navigation');
  const menuContent = mobileMenu.querySelector('.mobile-menu-content');
  const compactHeader = window.matchMedia('(max-width: 64rem)');

  function syncMenuLayout() {
    if (mobileMenu.open) mobileMenu.close();
    sectorNav.open = false;
    toggle.hidden = !compactHeader.matches;
    if (compactHeader.matches) menuContent.append(navigation);
    else toggle.before(navigation);
  }

  toggle.addEventListener('click', () => {
    sectorNav.open = false;
    mobileMenu.showModal();
    menuContent.scrollTop = 0;
  });
  navigation.addEventListener('click', (event) => {
    if (mobileMenu.open && event.target.closest('a[href]')) mobileMenu.close();
  });
  compactHeader.addEventListener('change', syncMenuLayout);
  syncMenuLayout();
}
