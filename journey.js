"use strict";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
// Each waypoint gives foot x, foot y and figure height as percentages of the scene.
const trail = {
  opening: [[45, 92, 19], [57, 87, 17], [71, 82, 15], [84, 77, 13], [84, 73, 12], [76, 68, 11], [87, 64, 10], [88, 59, 9], [77, 54, 8], [86, 48, 7]],
  chengdu: [[21, 95, 27], [28, 92, 26], [37, 90, 25], [51, 88, 24], [63, 86, 23], [72, 85, 23]],
  macau: [[51, 96, 32], [41, 95, 31], [31, 91, 27], [24, 87, 23], [19, 83, 19], [17, 78, 14]],
  hku: [[8, 96, 32], [25, 95, 31], [42, 93, 30], [59, 91, 29], [76, 89, 28], [91, 87, 27]],
  work: [[10,96,38],[27,95,37],[43,94,36],[65,95,37],[88,96,38]],
  summit: [[27, 95, 26], [24, 87, 23], [24, 82, 21], [15, 76, 19], [10, 70, 17], [17, 65, 16], [26, 64, 16], [45, 76, 26]],
};
const stages = Array.from(document.querySelectorAll("[data-scene]"), (stage) => {
  const image = stage.querySelector("img");
  return {
    stage,
    image,
    path: trail[stage.dataset.scene],
    chapter: stage.closest(".chapter"),
    isSummit: stage.dataset.scene === "summit",
    isOpening: stage.dataset.scene === "opening",
    width: 0,
    height: 0,
    offsetX: 0,
    offsetY: 0,
    cropX: 0,
    startX: 50,
    direction: 1,
    previousProgress: null,
    distance: 0,
    walkTimer: null,
  };
});

const summit = document.querySelector(".summit");
const cake = summit.querySelector(".cake");
const cakeAction = cake.querySelector(".cake-action");
const wishCue = document.querySelector(".wish-cue");
const letter = document.querySelector(".letter-section");
const letterTitle = document.querySelector("#letter-title");
const ending = document.querySelector(".ending");
const endingView = ending.querySelector(".ending-view");
const replay = document.querySelector(".replay");


let candle = "unlit";
let letterTimer = null;
let frame = null;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function layoutStage(scene) {
  const { image, stage, isOpening } = scene;
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  if (!width || !height) return;

  if (!isOpening || !image.naturalWidth) {
    Object.assign(scene, { width, height, offsetX: 0, offsetY: 0 });
    return;
  }

  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const artWidth = image.naturalWidth * scale;
  const artHeight = image.naturalHeight * scale;
  const styles = getComputedStyle(image);
  const startX = parseFloat(styles.getPropertyValue("--hero-start-x"));
  const top = parseFloat(styles.objectPosition.split(" ")[1]);
  Object.assign(scene, {
    width: artWidth,
    height: artHeight,
    cropX: width - artWidth,
    startX,
    offsetY: (height - artHeight) * top / 100,
  });
}

function pointOnTrail(path, progress) {
  const position = progress * (path.length - 1);
  const index = Math.min(Math.floor(position), path.length - 2);
  const t = position - index;
  const before = path[Math.max(0, index - 1)];
  const start = path[index];
  const end = path[index + 1];
  const after = path[Math.min(path.length - 1, index + 2)];
  return start.map((value, axis) => {
    const a = before[axis];
    const b = end[axis];
    const c = after[axis];
    return value + 0.5 * t * (b - a + t * (2 * a - 5 * value + 4 * b - c +
      t * (3 * value - a - 3 * b + c)));
  });
}

const book = document.querySelector(".chapters");
const landscape = book.querySelector(".landscape");
const layers = Array.from(landscape.querySelectorAll(".chapter, .crossing"));
const starts = [0, 1, 2, 3, 4, 5.5];
const ride = document.querySelector(".panorama");
const views = Array.from(ride.querySelectorAll(":scope > img"));
const ticket = landscape.querySelector(".ticket");
const cable = ride.querySelector(".cable");
layers.forEach(layer => {
  layer.style.setProperty("--backdrop", 'url("' + layer.querySelector("img").getAttribute("src") + '")');
});

function smooth(value) {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

// A single scroll coordinate drives the scenery, walking and ride, including in reverse.
function paintStory(quiet) {
  const time = -book.getBoundingClientRect().top / landscape.getBoundingClientRect().height;
  const reveal = starts.map((start,i) => i === 0 ? 1 : smooth((time - start + .42) / .56));
  const active = reveal.findLastIndex(amount => amount >= .5);
  for (const [i, layer] of layers.entries()) {
    const shown = reveal[i] > 0 && reveal[i+1] !== 1;
    layer.inert = i !== active;
    layer.style.visibility = shown ? "visible" : "hidden";
    if (!shown) continue;
    const t = reveal[i];
    const exit = reveal[i+1] || 0;
    const pan = quiet ? .5 : smooth((time - starts[i] + .12) / (i === 4 ? 1.36 : .86));
    const focus = [pan, .83 - .83*pan, pan, .48 + .52*pan, .5, .18 + .44*pan][i];
    layer.style.setProperty("--pan", focus);
    layer.style.setProperty("--text-alpha", smooth((t-.55)/.42) * (1-smooth(exit/.42)));
    layer.style.setProperty("--actor-alpha", smooth((t-.1)/.6) * (1-smooth(exit/.64)));
    layer.style.setProperty("--edge", (quiet ? -50 : 140 - 180*t) + "%");
    layer.style.opacity = quiet ? t : Math.min(1,t * 2);
    layer.style.setProperty("--lift", (quiet ? 0 : clamp((starts[i]-time)*38,-.05*landscape.offsetHeight,24)) + "px");
  }
  const flight = time - 4;
  const inside = smooth((flight - .43)/.34);
  const forest = smooth((flight - .85)/.24);
  views[1].style.opacity = inside;
  views[2].style.opacity = forest;
  const depart = smooth((flight - .23)/.53);
  ride.style.setProperty("--zoom", quiet ? 1 : 1 + .13 * depart);
  ride.style.setProperty("--car", (quiet ? 47 : 38 + 41*depart) + "%");
  cable.style.opacity = 1-inside;
  cable.inert = inside > .5;

  // The same pass rises over the tram, crosses into the bay and tears on boarding.
  const enter = smooth((time - 3.35)/.34);
  const validate = Math.max(validation, smooth((flight - .27)/.2));
  const leave = smooth((flight - .47)/.26);
  ticket.style.opacity = enter * (1-leave);
  ticket.inert = enter < .35 || leave > .4;
  ticket.style.visibility = enter && leave < 1 ? "visible" : "hidden";
  ticket.classList.toggle("punched", validate > .42);
  ticket.classList.toggle("torn", validate > .82);
  if (!quiet) {
    ticket.style.setProperty("--enter",enter);
    ticket.style.setProperty("--lift-pass",smooth(validate/.45));
    ticket.style.setProperty("--leave",leave);
  }
  return time;
}

let flightFrame;
let validation = 0;
function stopRide() {
  cancelAnimationFrame(flightFrame);
  validation = 0;
  queueJourney();
}

function board() {
  stopRide();
  const from = window.scrollY;
  const start = performance.now();
  const height = landscape.getBoundingClientRect().height;
  const startTime = -book.getBoundingClientRect().top / height;
  const bay = Math.max(startTime,4.23);
  function advance(now) {
    const elapsed = now-start;
    validation = clamp(elapsed/1050,0,1);
    const t = elapsed < 1100
      ? startTime + (bay-startTime)*smooth(elapsed/1100)
      : bay + (6.18-bay)*smooth((elapsed-1100)/7100);
    if (!reducedMotion.matches || elapsed >= 1100) {
      const target = reducedMotion.matches ? 4.8 : t;
      window.scrollTo({top:from+(target-startTime)*height,behavior:"instant"});
    }
    queueJourney();
    if (elapsed < (reducedMotion.matches ? 1100 : 8200)) flightFrame = requestAnimationFrame(advance);
    else stopRide();
  }
  flightFrame = requestAnimationFrame(advance);
}
ticket.onclick = board;
for (const event of ["wheel","touchstart","keydown","pointerdown"]) {
  window.addEventListener(event, stopRide, {passive:true});
}

function updateJourney() {
  frame = null;
  const viewport = window.innerHeight;
  const quiet = reducedMotion.matches;
  updateEnding(viewport);
  const time = paintStory(quiet);
  const readings = stages.map((scene) => [scene, scene.stage.getBoundingClientRect()]);

  for (const [scene, bounds] of readings) {
    if (scene.chapter?.style.visibility === "hidden" || bounds.bottom < 0 || bounds.top > viewport) continue;

    let progress;
    if (quiet) {
      progress = scene.isOpening ? 0 : scene.isSummit ? 1 : .61;
    } else if (scene.isOpening) {
      progress = clamp(window.scrollY / (bounds.height * .52), 0, 1);
    } else {
      const local = time - starts[layers.indexOf(scene.chapter)];
      progress = clamp((local + .12) / (scene.isSummit ? .78 : .86), 0, 1);
    }

    if (scene.isSummit && candle !== "unlit") progress = 1;
    const [x, y, figureHeight] = pointOnTrail(scene.path, progress);
    const [aheadX] = pointOnTrail(scene.path, clamp(progress + .015, 0, 1));
    const [behindX] = pointOnTrail(scene.path, clamp(progress - .015, 0, 1));
    if (scene.isSummit) {
      scene.stage.classList.toggle("seated", progress >= .99);
    }
    if (scene.previousProgress !== null && progress !== scene.previousProgress) {
      scene.direction = Math.sign(progress - scene.previousProgress);
    }
    const facing = (aheadX < behindX ? -1 : 1) * scene.direction;
    scene.stage.style.setProperty("--facing", facing);
    scene.stage.style.setProperty("--figure-height", `${figureHeight}%`);
    if (scene.isOpening) {
      const panX = scene.startX + (91 - scene.startX) * Math.min(1, progress * 2.75);
      scene.offsetX = scene.cropX * panX / 100;
      scene.stage.style.setProperty("--hero-pan-x", `${panX}%`);
    }
    const travelerX = scene.offsetX + scene.width * x / 100;
    const travelerY = scene.offsetY + scene.height * y / 100;
    scene.stage.style.setProperty("--walk-x", scene.isOpening ? `${travelerX}px` : `${x}%`);
    scene.stage.style.setProperty("--walk-y", scene.isOpening ? `${travelerY}px` : `${y}%`);
    if (!scene.isOpening) {
      const drift = quiet ? 0 : (progress - .5) * Math.min(10, bounds.height * .023);
      if (scene.stage.dataset.scene === "work") scene.stage.style.setProperty("--dusk", Math.max(0, progress - .55));
      scene.stage.style.setProperty("--drift", `${drift}px`);
    }

    if (!quiet && scene.previousProgress !== null &&
        Math.abs(progress - scene.previousProgress) > .0005) {
      const [oldX,oldY] = pointOnTrail(scene.path, scene.previousProgress);
      const distance = Math.hypot((x-oldX)*bounds.width, (y-oldY)*bounds.height);
      const now = performance.now();
      const elapsed = Math.min(100, now - (scene.lastStep || 0));
      scene.lastStep = now;
      // One cycle per two ordinary steps. Cap cadence during trackpad flicks.
      scene.distance += Math.min(distance / (bounds.height * figureHeight * .76), elapsed / 640);
      const phase = Math.floor(scene.distance * 6) % 6;
      const pose = scene.isOpening || scene.isSummit || scene.stage.dataset.scene === "work"
        ? [0, 2, 3, 5, 4, 1][phase] : phase;
      scene.stage.style.setProperty("--step", ((pose + 1) * 100 / 7) + "%");
      scene.stage.classList.add("is-walking");
      window.clearTimeout(scene.walkTimer);
      scene.walkTimer = window.setTimeout(() => scene.stage.classList.remove("is-walking"), 135);
    } else if (quiet) {
      scene.stage.classList.remove("is-walking");
    }
    scene.previousProgress = progress;
  }
}

function queueJourney() {
  if (frame === null) frame = requestAnimationFrame(updateJourney);
}

function resizeJourney() {
  stages.forEach(layoutStage);
  queueJourney();
}

function act(stage, duration = 2200) {
  clearTimeout(stage.rest);
  stage.classList.add("acting");
  stage.rest = setTimeout(() => stage.classList.remove("acting"), duration);
}

document.querySelectorAll("[data-open]").forEach(button => {
  const dialog = document.getElementById(button.dataset.open);
  const stage = button.closest(".chapter").querySelector(".stage");
  const open = () => {
    stage.classList.add("acting");
    dialog.showModal();
  };
  dialog.onclose = () => act(stage, 1400);
  button.onclick = open;

  dialog.querySelector("button").onclick = () => dialog.close();
  dialog.onclick = event => {
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  };
});

function setCandle(state) {
  candle = state;
  queueJourney();
  summit.dataset.candle = state;
  const label = {unlit:"Light the candle", lit:"Blow out the candle", blown:"Candle blown out"}[state];
  cake.setAttribute("aria-label", label);
  cakeAction.hidden = state === "blown";
  cakeAction.textContent = cakeAction.hidden ? "" : label;
  cakeAction.setAttribute("aria-live", "polite");
  cake.disabled = state === "blown";
  wishCue.textContent = state === "lit" ? "Make a wish." : "";
}

cake.addEventListener("click", () => {
  if (candle === "unlit") {
    setCandle("lit");
    return;
  }
  if (candle !== "lit") return;

  setCandle("blown");
  letter.hidden = false;
  ending.hidden = false;
  letterTimer = window.setTimeout(() => {
    letterTitle.focus({ preventScroll: true });
    letter.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "start" });
    letterTimer = null;
  }, reducedMotion.matches ? 0 : 1500);
});

replay.addEventListener("click", () => {
  window.clearTimeout(letterTimer);
  letterTimer = null;
  stopRide();
  stages.forEach(scene => { scene.previousProgress = null; scene.direction = 1; scene.distance = 0; scene.lastStep = 0; });
  document.querySelectorAll(".stage").forEach(stage => stage.classList.remove("acting", "is-walking"));
  setCandle("unlit");
  resetEnding();
  window.scrollTo({ top: 0, behavior: "instant" });
  letter.hidden = true;
  ending.hidden = true;
  if (window.location.hash) window.history.replaceState(null, "", "#opening");
  document.querySelector(".wordmark").focus({ preventScroll: true });
  queueJourney();
});

// Wait until the foreground is visible. Keep the whole illustration together
// so the boots, shadow and trail stay registered during the pullback.
function resetEnding() {
  endingView.classList.remove("in-view");
}

function updateEnding(viewport) {
  if (ending.hidden) return;
  const bounds = endingView.getBoundingClientRect();
  endingView.classList.toggle("in-view", bounds.bottom <= viewport + bounds.height*.07 && bounds.bottom > 0);
}

stages.forEach(({ image }) => image.addEventListener("load", resizeJourney));
window.addEventListener("scroll", queueJourney, { passive: true });
window.addEventListener("resize", resizeJourney);
if ("ResizeObserver" in window) {
  const observer = new ResizeObserver(resizeJourney);
  observer.observe(document.querySelector(".opening-art"));
  observer.observe(landscape);
}
reducedMotion.addEventListener("change", queueJourney);
resizeJourney();
