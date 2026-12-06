const root = document.documentElement;
const flight = document.querySelector('.flight');
const stage = document.querySelector('.flight-stage');
const header = document.querySelector('.topbar');
const website = document.querySelector('.website');
const about = document.querySelector('#about');
const descend = document.querySelector('.descend');
const descendText = descend.querySelector('.descend-label');
const [sky, city, facade, lobby, office, harbor] = stage.querySelectorAll('.shot');
const scenes = [...stage.querySelectorAll('.scene-caption')];
const explore = stage.querySelector('.flight-explore');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const shortViewport = window.matchMedia('(max-height: 19rem), (max-width: 25rem) and (max-height: 22rem)');
const chapterStops = [0, .205, .375, .55, .72, 1];
const captionStarts = [.155, .343, .51, .68, .875];

let scrollSpan = 1;
let paintedProgress = null;
let frame = null;

function ease(start, end, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

function placeShot(shot, { scale, y, opacity, x = 0, pitch = 0, roll = 0 }) {
  shot.style.transform = `perspective(1300px) translate3d(${x.toFixed(3)}%, ${y.toFixed(3)}%, 0) ` +
    `rotateZ(${roll.toFixed(2)}deg) rotateX(${pitch.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
  shot.style.opacity = opacity.toFixed(4);
}

function pulse(start, peak, end, progress) {
  return ease(start, peak, progress) - ease(peak, end, progress);
}

function openPortal(shot, opening, width, height) {
  const fullyOpen = opening >= .999;
  shot.classList.toggle('is-open', fullyOpen);
  if (fullyOpen) return;
  shot.style.setProperty('--aperture-x', `${width + opening * (130 - width)}%`);
  shot.style.setProperty('--aperture-y', `${height + opening * (130 - height)}%`);
}

function drawFlight(p) {
  if (p === paintedProgress) return;
  paintedProgress = p;

  const cloudDive = ease(0, .185, p);
  const levelOverCity = ease(.065, .205, p);
  const streetApproach = ease(.205, .347, p);
  const facadeRise = ease(.265, .375, p);
  const entranceApproach = ease(.375, .535, p);
  const lobbyGlide = ease(.455, .55, p);
  const meetingRoomApproach = ease(.55, .71, p);
  const officeGlide = ease(.624, .72, p);
  const windowApproach = ease(.72, .876, p);
  const harborClimb = ease(.82, 1, p);

  // The camera pitches through the clouds, then levels as the building comes up to meet it.
  placeShot(sky, {
    scale: 1.035 + .88 * cloudDive, y: -20 * cloudDive, x: -4 * cloudDive,
    pitch: -12 * cloudDive, roll: -3.4 * cloudDive, opacity: 1,
  });
  placeShot(city, {
    scale: 1.26 + .12 * levelOverCity + 1.04 * streetApproach,
    y: 9 * (1 - levelOverCity) - 7 * streetApproach, x: 3 * (1 - levelOverCity),
    pitch: 13 * (1 - levelOverCity) - 4 * streetApproach,
    roll: 2.5 * (1 - levelOverCity), opacity: ease(.052, .184, p),
  });
  placeShot(facade, {
    scale: 1.24 - .18 * facadeRise + 1.6 * entranceApproach,
    y: -9 * (1 - facadeRise) - 12 * entranceApproach,
    pitch: -9 * (1 - facadeRise), opacity: ease(.267, .354, p),
  });

  // Enlarge the outgoing doorway or window while revealing the incoming shot through it.
  placeShot(lobby, {
    scale: 1.105 - .06 * lobbyGlide + .85 * meetingRoomApproach,
    y: 3 * (1 - lobbyGlide) - 6 * meetingRoomApproach,
    x: -3.5 * meetingRoomApproach, roll: -1.1 * meetingRoomApproach,
    opacity: ease(.425, .51, p),
  });
  placeShot(office, {
    scale: 1.16 - .1 * officeGlide + .96 * windowApproach,
    y: 4 * (1 - officeGlide) + 6 * windowApproach,
    x: -3 * (1 - officeGlide) + 5 * windowApproach,
    roll: 1.4 * (1 - officeGlide), opacity: ease(.595, .687, p),
  });
  placeShot(harbor, {
    scale: 1.43 - .37 * harborClimb, y: 9 * (1 - harborClimb),
    x: 4 * (1 - harborClimb), pitch: 9 * (1 - harborClimb),
    roll: -2.4 * (1 - harborClimb), opacity: ease(.789, .899, p),
  });
  openPortal(lobby, ease(.423, .551, p) ** 1.55, 6, 13);
  openPortal(office, ease(.595, .721, p) ** 1.3, 10, 18);
  openPortal(harbor, ease(.78, .93, p) ** 1.25, 20, 13);

  const titleExit = ease(.016, .115, p);
  const mist = .38 * pulse(.052, .115, .18, p);
  const entranceLight = .22 * pulse(.442, .481, .525, p);
  const glassReflection = .2 * pulse(.792, .853, .929, p);
  const streetShadow = .38 * pulse(.244, .286, .34, p);
  stage.style.setProperty('--title-opacity', (1 - titleExit).toFixed(3));
  stage.style.setProperty('--title-y', `${(-52 * titleExit).toFixed(2)}px`);
  stage.style.setProperty('--shade', (1 - .58 * ease(.042, .21, p)).toFixed(3));
  stage.style.setProperty('--haze', (mist + entranceLight + glassReflection).toFixed(3));
  stage.style.setProperty('--transition-shadow', streetShadow.toFixed(3));
  stage.style.setProperty('--progress', `${(100 * p).toFixed(2)}%`);
}

function position() {
  return -flight.getBoundingClientRect().top / scrollSpan;
}

function nextChapter(current) {
  return chapterStops.find((stop) => stop > current + 1 / scrollSpan);
}

function showCaption(progress) {
  const active = captionStarts.findLastIndex((start) => progress >= start);
  scenes.forEach((scene, index) => {
    const hidden = index !== active;
    if (scene.hidden === hidden) return;
    if (hidden && scene.contains(document.activeElement)) descend.focus({ preventScroll: true });
    scene.hidden = hidden;
  });
  const hideExplore = progress > .055;
  if (hideExplore && explore.contains(document.activeElement)) descend.focus({ preventScroll: true });
  explore.hidden = hideExplore;
}

function render() {
  frame = null;

  const entered = website.getBoundingClientRect().top <= header.offsetHeight;
  header.classList.toggle('over-paper', entered);

  if (!root.classList.contains('motion')) return;
  const progress = Math.max(0, Math.min(1, position()));
  drawFlight(progress);
  showCaption(progress);

  const label = progress < .055 ? descend.dataset.start
    : nextChapter(progress) === undefined ? descend.dataset.finish : descend.dataset.continue;
  if (descendText.textContent !== label) descendText.textContent = label;
}

function requestRender() {
  if (frame === null) frame = requestAnimationFrame(render);
}

function measure() {
  scrollSpan = Math.max(1, flight.offsetHeight - stage.offsetHeight);
  requestRender();
}

function applyMotionPreference() {
  const motion = !reduceMotion.matches && !shortViewport.matches;
  const active = document.activeElement;
  const restoreFocus = !motion && (active === descend || scenes.some((scene) => scene.contains(active)));
  root.classList.toggle('motion', motion);
  if (!motion) {
    drawFlight(0);
    showCaption(0);
    if (restoreFocus) explore.querySelector('a').focus({ preventScroll: true });
  }
  measure();
}

descend.addEventListener('click', () => {
  const next = nextChapter(position());
  if (next === undefined) {
    about.scrollIntoView({ behavior: 'smooth' });
    about.focus({ preventScroll: true });
    return;
  }
  const top = window.scrollY + flight.getBoundingClientRect().top + scrollSpan * next;
  window.scrollTo({ top, behavior: 'smooth' });
});

window.addEventListener('scroll', requestRender, { passive: true });
window.addEventListener('resize', measure, { passive: true });
window.addEventListener('pageshow', measure);
window.addEventListener('hashchange', measure);
reduceMotion.addEventListener('change', applyMotionPreference);
shortViewport.addEventListener('change', applyMotionPreference);

applyMotionPreference();
