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
const wheelQuietMs = 145;
const wheelRestartGap = 70;
const swipeThreshold = 12;

let scrollSpan = 1;
let paintedProgress = null;
let frame = null;
let previousFrame = null;
let cameraMove = null;
let wheelGesture = null;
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
  const facadeRise = ease(.269, .375, p);
  const entranceApproach = ease(.375, .516, p);
  const lobbyGlide = ease(.471, .55, p);
  const meetingRoomApproach = ease(.55, .698, p);
  const officeGlide = ease(.637, .72, p);
  const windowApproach = ease(.72, .876, p);
  const harborClimb = ease(.82, 1, p);

  // The camera pitches through the clouds, then levels as the building comes up to meet it.
  placeShot(sky, {
    scale: 1.035 + .98 * cloudDive, y: -24 * cloudDive, x: -4 * cloudDive,
    pitch: -14 * cloudDive, roll: -3.4 * cloudDive, opacity: 1,
  });
  placeShot(city, {
    scale: 1.26 + .12 * levelOverCity + 1.04 * streetApproach,
    y: 9 * (1 - levelOverCity) - 7 * streetApproach, x: 3 * (1 - levelOverCity),
    pitch: 13 * (1 - levelOverCity) - 4 * streetApproach,
    roll: 2.5 * (1 - levelOverCity), opacity: ease(.074, .168, p),
  });
  placeShot(facade, {
    scale: 1.25 - .19 * facadeRise + 2.4 * entranceApproach,
    y: -13 * (1 - facadeRise) - 13 * entranceApproach,
    pitch: -11 * (1 - facadeRise), opacity: ease(.281, .352, p),
  });

  // Enlarge the outgoing doorway or window while revealing the incoming shot through it.
  placeShot(lobby, {
    scale: 1.145 - .1 * lobbyGlide + 1.15 * meetingRoomApproach,
    y: 3 * (1 - lobbyGlide) - 6 * meetingRoomApproach,
    x: -3.5 * meetingRoomApproach, roll: -1.1 * meetingRoomApproach,
    opacity: ease(.449, .493, p),
  });
  placeShot(office, {
    scale: 1.16 - .1 * officeGlide + .96 * windowApproach,
    y: 4 * (1 - officeGlide) + 6 * windowApproach,
    x: -3 * (1 - officeGlide) + 5 * windowApproach,
    roll: 1.4 * (1 - officeGlide), opacity: ease(.618, .66, p),
  });
  placeShot(harbor, {
    scale: 1.43 - .37 * harborClimb, y: 9 * (1 - harborClimb),
    x: 4 * (1 - harborClimb), pitch: 9 * (1 - harborClimb),
    roll: -2.4 * (1 - harborClimb), opacity: ease(.818, .869, p),
  });
  openPortal(lobby, ease(.445, .542, p) ** 2.1, 5, 10);
  openPortal(office, ease(.612, .708, p) ** 1.9, 8, 14);
  openPortal(harbor, ease(.81, .915, p) ** 1.65, 16, 12);

  const titleExit = ease(.016, .115, p);
  const mist = .46 * pulse(.054, .111, .166, p);
  const entranceLight = .17 * pulse(.465, .495, .53, p);
  const glassReflection = .16 * pulse(.817, .86, .921, p);
  const streetShadow = .62 * pulse(.251, .282, .334, p);
  stage.style.setProperty('--title-opacity', (1 - titleExit).toFixed(3));
  stage.style.setProperty('--title-y', `${(-52 * titleExit).toFixed(2)}px`);
  stage.style.setProperty('--shade', (1 - .58 * ease(.042, .21, p)).toFixed(3));
  stage.style.setProperty('--haze', (mist + entranceLight + glassReflection).toFixed(3));
  stage.style.setProperty('--transition-shadow', streetShadow.toFixed(3));
  stage.style.setProperty('--progress', `${(100 * p).toFixed(2)}%`);
}

function position() {
  const progress = -flight.getBoundingClientRect().top / scrollSpan;
  if (progress <= 0 || progress >= 1) return progress;

  // Give every scene the same scroll distance while preserving the camera timeline.
  const section = progress * (chapterStops.length - 1);
  const index = Math.floor(section);
  const start = chapterStops[index];
  return start + (chapterStops[index + 1] - start) * (section - index);
}

function nextChapter(current, direction = 1) {
  const tolerance = 1 / scrollSpan;
  return direction > 0
    ? chapterStops.find((stop) => stop > current + tolerance)
    : chapterStops.findLast((stop) => stop < current - tolerance);
}

function scrollToChapter(chapter) {
  const from = paintedProgress ?? position();
  cameraMove = {
    from, to: chapter, start: performance.now(),
    duration: Math.max(320, Math.min(1150, 1000 * Math.abs(chapter - from) / .175)),
  };
  const section = chapterStops.indexOf(chapter) / (chapterStops.length - 1);
  const top = window.scrollY + flight.getBoundingClientRect().top + scrollSpan * section;
  window.scrollTo({ top, behavior: 'instant' });
  requestRender();
}

function gestureChapter(direction) {
  if (!root.classList.contains('motion') ||
      flight.getBoundingClientRect().bottom <= header.offsetHeight) return undefined;
  return nextChapter(position(), direction);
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

  const entered = website.getBoundingClientRect().top <= header.offsetHeight;
  header.classList.toggle('over-paper', entered);

  if (!root.classList.contains('motion')) return;
  const target = Math.max(0, Math.min(1, position()));
  let progress = target;
  let captionOpacity = 1;
  if (cameraMove && (entered || Math.abs(target - cameraMove.to) > .003)) cameraMove = null;
  if (cameraMove) {
    const t = Math.max(0, Math.min(1, (now - cameraMove.start) / cameraMove.duration));
    // Move off the wide shot, accelerate through the opening, then level out inside.
    const glide = .18 * t * (2 - t) + .82 * ease(0, 1, t);
    progress = cameraMove.from + (cameraMove.to - cameraMove.from) * glide;
    captionOpacity = 1 - ease(0, .22, t) + ease(.76, 1, t);
    if (t < 1) requestRender();
    else cameraMove = null;
  }
  // Ease the camera only. The page and its links keep their native scroll position.
  else if (!entered && paintedProgress !== null && Math.abs(target - paintedProgress) > .001) {
    const elapsed = Math.min(34, previousFrame === null ? 16 : now - previousFrame);
    const distance = target - paintedProgress;
    const follow = 1 - Math.exp(-elapsed / 96);
    progress = paintedProgress + Math.sign(distance) * Math.min(Math.abs(distance) * follow, elapsed / 950);
    requestRender();
  }
  previousFrame = now;
  stage.style.setProperty('--flight-caption-opacity', captionOpacity.toFixed(3));
  drawFlight(progress);
  showCaption(progress);

  const label = progress < .055 ? descend.dataset.start
    : nextChapter(progress) === undefined ? descend.dataset.finish : descend.dataset.continue;
  if (descendText.textContent !== label) descendText.textContent = label;
}

function requestRender() {
  if (frame === null) frame = requestAnimationFrame(render);
}

function measure(event) {
  const span = Math.max(1, flight.offsetHeight - stage.offsetHeight);
  if (span !== scrollSpan || event?.persisted || event?.type === 'hashchange') {
    paintedProgress = null;
    cameraMove = null;
    previousFrame = null;
    wheelGesture = null;
  }
  scrollSpan = span;
  requestRender();
}

function applyMotionPreference() {
  const motion = !reduceMotion.matches && !shortViewport.matches;
  const active = document.activeElement;
  const restoreFocus = !motion && (active === descend || scenes.some((scene) => scene.contains(active)));
  root.classList.toggle('motion', motion);
  if (!motion) {
    wheelGesture = null;
    touch = null;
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
  scrollToChapter(next);
});

function onWheel(event) {
  if (!root.classList.contains('motion') || !event.cancelable ||
      event.ctrlKey || event.metaKey || event.shiftKey ||
      event.target.closest?.('.sector-nav-list') ||
      !event.deltaY) return;
  if (flight.getBoundingClientRect().bottom <= header.offsetHeight) {
    wheelGesture = null;
    return;
  }
  const direction = Math.sign(event.deltaY);
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1;
  const distance = Math.abs(event.deltaY) * unit;
  const now = event.timeStamp;
  if (wheelGesture) {
    const gap = now - wheelGesture.last;
    const settling = paintedProgress === null || Math.abs(paintedProgress - wheelGesture.target) > .003;
    const decayed = wheelGesture.distance <= wheelGesture.peak * .5;
    const rising = distance >= Math.max(2, wheelGesture.distance * 1.6);
    const reversal = direction !== wheelGesture.direction && distance >= 4;
    const distinctPause = gap >= wheelRestartGap && gap >= wheelGesture.interval * 2;
    const newStroke = distinctPause && (reversal ||
      (!settling && wheelGesture.single && distance >= wheelGesture.distance) || (decayed && rising));
    // Two rising samples after the camera settles also identify a new finger stroke
    // when its first packets immediately follow the previous inertial tail.
    const renewed = !settling && decayed && rising && wheelGesture.rising;
    const lateTail = gap < (settling ? 320 : 230) && decayed && distance < wheelGesture.distance;
    if (!newStroke && !renewed && (gap < wheelQuietMs || lateTail)) {
      wheelGesture.last = now;
      wheelGesture.interval = wheelGesture.single ? gap : .7 * wheelGesture.interval + .3 * gap;
      wheelGesture.single = false;
      wheelGesture.rising = distance > wheelGesture.distance && direction === wheelGesture.direction;
      wheelGesture.distance = distance;
      wheelGesture.peak = Math.max(wheelGesture.peak, distance);
      event.preventDefault();
      return;
    }
  }

  wheelGesture = null;
  const chapter = gestureChapter(direction);
  if (chapter === undefined) return;
  wheelGesture = { direction, last: now, interval: 0, distance, peak: distance, single: true, rising: false, target: chapter };
  event.preventDefault();
  scrollToChapter(chapter);
}

flight.addEventListener('wheel', onWheel, { passive: false });
header.addEventListener('wheel', onWheel, { passive: false });

flight.addEventListener('touchstart', (event) => {
  const finger = event.touches[0];
  touch = root.classList.contains('motion') && event.touches.length === 1
    ? { x: finger.clientX, y: finger.clientY, consumed: false }
    : null;
}, { passive: true });

flight.addEventListener('touchmove', (event) => {
  if (!touch || event.touches.length !== 1 || !event.cancelable) return;
  if (touch.consumed) {
    event.preventDefault();
    return;
  }

  const finger = event.touches[0];
  const distance = touch.y - finger.clientY;
  const direction = Math.sign(distance);
  if (!direction) return;
  const chapter = gestureChapter(direction);
  if (chapter === undefined || Math.abs(distance) < Math.abs(finger.clientX - touch.x)) {
    touch = null;
    return;
  }
  event.preventDefault();
  if (Math.abs(distance) >= swipeThreshold) {
    touch.consumed = true;
    scrollToChapter(chapter);
  }
}, { passive: false });

function endTouch() {
  touch = null;
}

flight.addEventListener('touchend', endTouch, { passive: true });
flight.addEventListener('touchcancel', endTouch, { passive: true });

window.addEventListener('scroll', requestRender, { passive: true });
window.addEventListener('resize', measure, { passive: true });
window.addEventListener('pageshow', measure);
window.addEventListener('hashchange', measure);
reduceMotion.addEventListener('change', applyMotionPreference);
shortViewport.addEventListener('change', applyMotionPreference);

applyMotionPreference();
