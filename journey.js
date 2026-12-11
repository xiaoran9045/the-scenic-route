"use strict";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const trail = {
  opening: [[45, 92], [57, 87], [71, 82], [84, 77], [84, 73], [76, 68], [87, 64], [88, 59], [77, 54], [86, 48]],
  chengdu: [[6, 94], [23, 90], [40, 88], [57, 86], [74, 87], [93, 90]],
  macau: [[51, 96], [41, 95], [31, 91], [24, 87], [19, 83], [19, 78]],
  "hong-kong": [[16, 94], [29, 90], [44, 88], [58, 86], [73, 86], [87, 83]],
  summit: [[27, 95], [24, 87], [24, 82], [15, 76], [10, 70], [17, 65], [26, 64], [34, 69]],
};
const notes = {
  ginkgo: ["A little gold", "Some places stay with you the way autumn light does."],
  panda: ["A small hello", "A little panda, keeping a piece of home company."],
  tea: ["Stay for tea", "There’s always time for one more cup."],
  meeting: ["Where we met", "Somewhere in this city, our paths crossed. I’m really glad they did."],
};

const stages = Array.from(document.querySelectorAll("[data-scene]"), (stage) => {
  const image = stage.querySelector("img");
  return {
    stage,
    image,
    path: trail[stage.dataset.scene],
    isOpening: stage.dataset.scene === "opening",
    width: 0,
    height: 0,
    offsetX: 0,
    offsetY: 0,
    cropX: 0,
    startX: 50,
    direction: 1,
    previousProgress: null,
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

let activeNote = null;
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

function updateJourney() {
  frame = null;
  const viewport = window.innerHeight;
  const quiet = reducedMotion.matches;
  const readings = stages.map((scene) => [scene, scene.stage.getBoundingClientRect()]);

  for (const [scene, bounds] of readings) {
    if (bounds.bottom < 0 || bounds.top > viewport) continue;

    let progress;
    if (quiet) {
      progress = scene.isOpening ? 0 : .61;
    } else if (scene.isOpening) {
      progress = clamp(window.scrollY / (bounds.height * .52), 0, 1);
    } else {
      progress = clamp((viewport * .92 - bounds.top) / (viewport * .83), 0, 1);
    }

    const [x, y] = pointOnTrail(scene.path, progress);
    const [aheadX] = pointOnTrail(scene.path, clamp(progress + .015, 0, 1));
    const [behindX] = pointOnTrail(scene.path, clamp(progress - .015, 0, 1));
    if (scene.previousProgress !== null && progress !== scene.previousProgress) {
      scene.direction = Math.sign(progress - scene.previousProgress);
    }
    const facing = (aheadX < behindX ? -1 : 1) * scene.direction;
    scene.stage.style.setProperty("--facing", facing);
    scene.stage.style.setProperty("--distance-scale", scene.stage.dataset.scene === "macau" ? 1 - progress * .25 : 1);
    if (scene.isOpening) {
      const panX = scene.startX + (91 - scene.startX) * progress;
      scene.offsetX = scene.cropX * panX / 100;
      scene.stage.style.setProperty("--hero-pan-x", `${panX}%`);
    }
    const travelerX = scene.offsetX + scene.width * x / 100;
    const travelerY = scene.offsetY + scene.height * y / 100;
    scene.stage.style.setProperty("--walk-x", `${travelerX}px`);
    scene.stage.style.setProperty("--walk-y", `${travelerY}px`);
    if (!scene.isOpening) {
      const drift = quiet ? 0 : (progress - .5) * Math.min(10, bounds.height * .023);
      scene.stage.style.setProperty("--drift", `${drift}px`);
    }

    if (!quiet && scene.previousProgress !== null &&
        Math.abs(progress - scene.previousProgress) > .0005) {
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

function closeNote(returnFocus = false) {
  if (!activeNote) return;
  const { button, panel } = activeNote;
  button.setAttribute("aria-expanded", "false");
  panel.hidden = true;
  activeNote = null;
  if (returnFocus) button.focus({ preventScroll: true });
}

document.querySelectorAll(".hotspot").forEach((button) => {
  button.addEventListener("click", () => {
    const alreadyOpen = activeNote?.button === button;
    closeNote();
    if (alreadyOpen) return;

    const panel = document.getElementById(button.getAttribute("aria-controls"));
    const [title, copy] = notes[button.dataset.note];
    panel.querySelector(".note-title").textContent = title;
    panel.querySelector(".note-text").textContent = copy;
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    activeNote = { button, panel };
    if (button.dataset.note === "meeting") {
      panel.scrollIntoView({ block: "nearest", behavior: reducedMotion.matches ? "instant" : "smooth" });
    }
  });
});

document.querySelectorAll(".note-close").forEach((button) => {
  button.addEventListener("click", () => closeNote(true));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && activeNote) closeNote(true);
});

document.addEventListener("click", (event) => {
  if (activeNote && !activeNote.button.contains(event.target) && !activeNote.panel.contains(event.target)) {
    closeNote();
  }
});

function setCandle(state) {
  candle = state;
  summit.dataset.candle = state;
  const label = state === "lit" ? "Blow out the candle" : "Light the candle";
  cake.setAttribute("aria-label", label);
  cakeAction.textContent = label;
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
  }, reducedMotion.matches ? 0 : 720);
});

replay.addEventListener("click", () => {
  window.clearTimeout(letterTimer);
  letterTimer = null;
  closeNote();
  setCandle("unlit");
  endingView.classList.remove("in-view");
  window.scrollTo({ top: 0, behavior: "instant" });
  letter.hidden = true;
  ending.hidden = true;
  if (window.location.hash) window.history.replaceState(null, "", "#opening");
  document.querySelector(".wordmark").focus({ preventScroll: true });
  queueJourney();
});

if ("IntersectionObserver" in window) {
  const endingObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) endingView.classList.add("in-view");
  }, { threshold: .15 });
  endingObserver.observe(endingView);
} else {
  endingView.classList.add("in-view");
}

stages.forEach(({ image }) => image.addEventListener("load", resizeJourney));
window.addEventListener("scroll", queueJourney, { passive: true });
window.addEventListener("resize", resizeJourney);
reducedMotion.addEventListener("change", queueJourney);
resizeJourney();
