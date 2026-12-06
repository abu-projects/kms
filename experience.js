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
const chapterStops = [0, .205, .375, .55, .72, 1];
const captionStarts = [.155, .343, .51, .68, .875];
const wheelPause = 110;
const swipeThreshold = 12;

let scrollSpan = 1;
let paintedProgress = null;
let destination = null;
let travel = null;
let frame = null;
let wheel = null;
let touch = null;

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
  if (fullyOpen || opening === 0) return;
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

function nextChapter(direction, current) {
  const tolerance = 1 / scrollSpan;
  return direction > 0
    ? chapterStops.find((stop) => stop > current + tolerance)
    : chapterStops.findLast((stop) => stop < current - tolerance);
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

function render(now) {
  frame = null;
  if (travel && Math.abs(window.scrollY - travel.previous) > 1) {
    travel = null;
    destination = null;
  }
  if (travel) {
    const t = Math.min(1, Math.max(0, (now - travel.started) / travel.duration));
    const progress = .25 * t * (2 - t) + .75 * t * t * (3 - 2 * t);
    window.scrollTo({ top: travel.from + (travel.to - travel.from) * progress, behavior: 'instant' });
    travel.previous = window.scrollY;
    if (t === 1) travel = null;
    else requestRender();
  }

  const entered = website.getBoundingClientRect().top <= header.offsetHeight;
  header.classList.toggle('over-paper', entered);

  if (reduceMotion.matches) return;
  const progress = Math.max(0, Math.min(1, position()));
  if (!travel) destination = null;
  drawFlight(progress);
  showCaption(progress);

  const label = progress < .055 ? descend.dataset.start
    : nextChapter(1, progress) === undefined ? descend.dataset.finish : descend.dataset.continue;
  if (descendText.textContent !== label) descendText.textContent = label;
}

function requestRender() {
  if (frame === null) frame = requestAnimationFrame(render);
}

function measure(event) {
  const span = Math.max(1, flight.offsetHeight - stage.offsetHeight);
  if (span !== scrollSpan || event?.persisted || event?.type === 'hashchange') {
    travel = null;
    destination = null;
  }
  scrollSpan = span;
  requestRender();
}

function applyMotionPreference() {
  root.classList.toggle('motion', !reduceMotion.matches);
  if (reduceMotion.matches) {
    drawFlight(0);
    showCaption(0);
    wheel = null;
    touch = null;
  }
  measure();
}

function canStep(direction) {
  if (reduceMotion.matches || flight.getBoundingClientRect().bottom <= header.offsetHeight) return false;
  const current = destination ?? position();
  return nextChapter(direction, current) !== undefined;
}

function step(direction, focusAbout = false) {
  const current = destination ?? position();
  const next = nextChapter(direction, current);
  if (next === undefined) {
    travel = null;
    destination = null;
    about.scrollIntoView({ behavior: 'smooth' });
    if (focusAbout) about.focus({ preventScroll: true });
    return;
  }
  destination = next;
  const from = window.scrollY;
  const to = from + flight.getBoundingClientRect().top + scrollSpan * next;
  const duration = Math.min(780, Math.max(260, 650 * Math.abs(to - from) / (scrollSpan * .17)));
  travel = { from, to, previous: from, duration, started: performance.now() };
  requestRender();
}

descend.addEventListener('click', () => step(1, true));

flight.addEventListener('wheel', (event) => {
  if (reduceMotion.matches || event.ctrlKey || event.metaKey || event.shiftKey ||
      Math.abs(event.deltaX) >= Math.abs(event.deltaY) || !event.cancelable) return;
  const now = event.timeStamp;
  const direction = Math.sign(event.deltaY);
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.offsetHeight : 1;
  const magnitude = Math.abs(event.deltaY) * unit;

  // A reversal or a fresh acceleration can interrupt a decaying trackpad gesture.
  const continuing = wheel && now - wheel.last < wheelPause &&
    (direction === wheel.direction || magnitude < 4) &&
    !(now - wheel.start >= 80 && wheel.delta <= wheel.peak / 2 &&
      magnitude >= Math.max(5, wheel.delta * 2.25));

  if (continuing) {
    wheel.last = now;
    wheel.delta = magnitude;
    wheel.peak = Math.max(wheel.peak, magnitude);
    event.preventDefault();
    return;
  }
  wheel = null;
  if (!canStep(direction)) return;

  wheel = { start: now, last: now, direction, delta: magnitude, peak: magnitude };
  event.preventDefault();
  step(direction);
}, { passive: false });

flight.addEventListener('touchstart', (event) => {
  const first = event.touches[0];
  touch = !reduceMotion.matches && event.touches.length === 1
    ? { x: first.clientX, y: first.clientY, consumed: false }
    : null;
}, { passive: true });

flight.addEventListener('touchmove', (event) => {
  if (touch === null || event.touches.length !== 1) return;
  const first = event.touches[0];
  const distance = touch.y - first.clientY;
  if (touch.consumed) {
    event.preventDefault();
    return;
  }
  if (Math.abs(distance) < Math.abs(first.clientX - touch.x)) {
    touch = null;
    return;
  }
  const direction = Math.sign(distance);
  if (!direction || !canStep(direction) || !event.cancelable) {
    touch = null;
    return;
  }
  event.preventDefault();
  if (Math.abs(distance) >= swipeThreshold) {
    touch.consumed = true;
    step(direction);
  }
}, { passive: false });

function endTouch() {
  touch = null;
}

flight.addEventListener('touchend', endTouch);
flight.addEventListener('touchcancel', endTouch);

window.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey ||
      event.target.closest?.('input, textarea, select, [contenteditable]')) return;
  const { key } = event;
  if (event.target.closest?.('.sector-nav') || (key === ' ' && event.target.closest?.('a, button'))) return;
  const direction = key === 'ArrowDown' || key === 'PageDown' || (key === ' ' && !event.shiftKey) ? 1
    : key === 'ArrowUp' || key === 'PageUp' || key === ' ' ? -1 : 0;
  if (!direction || !canStep(direction)) return;
  event.preventDefault();
  if (!event.repeat) step(direction);
});

window.addEventListener('scroll', requestRender, { passive: true });
window.addEventListener('resize', measure, { passive: true });
window.addEventListener('pageshow', measure);
window.addEventListener('hashchange', measure);
reduceMotion.addEventListener('change', applyMotionPreference);

applyMotionPreference();
