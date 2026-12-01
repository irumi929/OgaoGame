const objects = {
  basket: { name: "菜籃", obstacle: true, points: 10 },
  stone: { name: "俗投", obstacle: true, points: 10 },
  greens: { name: "青菜", obstacle: false, points: 20 },
  rice: { name: "磅米芳", obstacle: false, points: 30 },
};

const $ = (id) => document.getElementById(id);
const screens = [$("start-screen"), $("play-screen"), $("result-screen")];
const dialog = $("event-dialog");
const choices = $("event-choices");
const continueButton = $("event-continue");
const road = $("game-road");
const roadObjects = $("road-objects");
const warning = $("road-warning");
const feedback = $("game-feedback");
const laneNames = ["left", "center", "right"];
const laneText = { left: "左線", center: "中線", right: "右線" };
const laneGuides = Array.from($("lane-guides").children);
const bestScores = new Map();
const imageLoads = new Map();
let run;
let mode = "start";
let frameId;
let clockAt;
let sceneVersion = 0;
let afterContinue;

function showScreen(id) {
  for (const screen of screens) screen.hidden = screen.id !== id;
}

function loadArtwork(kind) {
  if (imageLoads.has(kind)) return imageLoads.get(kind);
  const [filename, , local] = artwork[kind];
  const paths = [`./assets/images/${filename}`];
  if (local) paths.push(local);
  const promise = new Promise((resolve) => {
    const img = new Image();
    function tryPath(index) {
      if (index === paths.length) {
        resolve(null);
        return;
      }
      img.onload = () => resolve(paths[index]);
      img.onerror = () => tryPath(index + 1);
      img.src = paths[index];
    }
    tryPath(0);
  });
  imageLoads.set(kind, promise);
  return promise;
}

function setMode(next) {
  mode = next;
  clockAt = document.hidden ? undefined : performance.now();
  if (frameId !== undefined) cancelAnimationFrame(frameId);
  frameId = undefined;
  scheduleFrame();
}

function scheduleFrame() {
  if (frameId !== undefined || document.hidden || (mode !== "road" && mode !== "cat-timer")) return;
  frameId = requestAnimationFrame((now) => {
    frameId = undefined;
    advance(now);
    scheduleFrame();
  });
}

function advance(now) {
  if (document.hidden || (mode !== "road" && mode !== "cat-timer")) return;
  const elapsed = Math.max(0, now - (clockAt ?? now));
  clockAt = now;
  if (mode === "cat-timer") {
    run.catTime = Math.min(run.catLimit, run.catTime + elapsed);
    updateCatMeter();
    if (run.catTime >= run.catLimit) concludeChoice(outcomes.catLoss);
    return;
  }

  const target = Math.min(run.duration, run.time + elapsed);
  while (run.next < run.events.length && run.events[run.next].at <= target) {
    const event = run.events[run.next++];
    run.time = event.at;
    resolveRoadEvent(event);
    if (mode !== "road") return;
  }
  run.time = target;
  renderRoad();
}

function startGame(difficulty) {
  const level = levels[difficulty];
  run = {
    difficulty,
    catLimit: level.catLimit,
    events: level.events,
    duration: level.events.at(-1).at,
    time: 0,
    next: 0,
    lane: 1,
    score: 0,
    falls: 3,
    fallUntil: 0,
    sprites: new Map(),
    danger: null,
    feedbackUntil: 0,
    catTime: 0,
  };
  sceneVersion++;
  if (dialog.open) dialog.close();
  clearWarning();
  roadObjects.replaceChildren();
  setFeedback("");
  showScreen("play-screen");
  renderRoad();
  $("play-heading").focus();
  setMode("road");
}

function renderRoad() {
  $("player-group").dataset.lane = laneNames[run.lane];
  $("player-fall").hidden = run.time >= run.fallUntil;
  $("score").textContent = run.score;
  $("falls-remaining").textContent = run.falls;
  const progress = $("market-progress");
  const routePercent = run.time / run.duration * 100;
  road.style.setProperty("--road-pan", `${100 - routePercent}%`);
  const percent = Math.floor(routePercent);
  progress.value = percent;
  progress.textContent = `${percent}%`;
  if (feedback.textContent && run.time >= run.feedbackUntil) feedback.textContent = "";

  const current = run;
  for (const [id, sprite] of run.sprites) {
    if (id < run.next) {
      sprite.remove();
      run.sprites.delete(id);
    }
  }
  for (let i = run.next; i < run.events.length; i++) {
    const event = run.events[i];
    const remaining = event.at - run.time;
    if (remaining > 3000) break;
    const isScooter = event.kind === "scooter" && event.lane === run.danger;
    if (!Object.hasOwn(objects, event.kind) && !isScooter) continue;
    if (!run.sprites.has(event.id)) {
      const sprite = document.createElement("div");
      sprite.className = "road-object";
      sprite.dataset.lane = event.lane;
      const icon = document.createElement("span");
      icon.textContent = artwork[event.kind][1];
      sprite.append(icon);
      roadObjects.append(sprite);
      run.sprites.set(event.id, sprite);
      loadArtwork(event.kind).then((src) => {
        if (!src || current !== run || !sprite.isConnected) return;
        const img = document.createElement("img");
        img.src = src;
        img.alt = "";
        img.style.cssText = "max-height: 3.75rem; margin-inline: auto; object-fit: contain";
        sprite.replaceChildren(img);
      });
    }
    const sprite = run.sprites.get(event.id);
    const travelTime = isScooter ? run.warningLead : 3000;
    const distance = 1 - Math.min(1, remaining / travelTime);
    sprite.style.setProperty("--object-y", `${17 + distance * 67}%`);
    sprite.style.transform = `translate(-50%, -50%) scale(${0.55 + distance * 0.45})`;
    sprite.style.fontSize = "clamp(1.6rem, 7vw, 3rem)";
  }
}

function setFeedback(message) {
  feedback.textContent = message;
  run.feedbackUntil = run.time + 1250;
}

function award(points, description) {
  run.score += points;
  setFeedback(`${description} +${points}`);
}

function clearWarning() {
  warning.textContent = "";
  for (const lane of laneGuides) lane.classList.remove("is-danger");
  run.danger = null;
}

function resolveRoadEvent(event) {
  const sameLane = event.lane === laneNames[run.lane];
  const object = objects[event.kind];
  if (object) {
    const { name } = object;
    if (object.obstacle && sameLane) {
      run.falls--;
      run.fallUntil = run.time + 1250;
      setFeedback(`阿嬤被${name}絆倒了！`);
      if (run.falls === 0) finish(event.kind, `阿嬤被${name}絆倒，這局逛到這裡。`);
    } else if (object.obstacle || sameLane) {
      award(object.points, `${object.obstacle ? "閃過" : "撿到"}${name}。`);
    }
    return;
  }

  switch (event.kind) {
    case "cat":
      openCat();
      break;
    case "rival":
      openRival();
      break;
    case "warning":
      run.danger = event.lane;
      run.warningLead = run.events[run.next].at - event.at;
      laneGuides.find((lane) => lane.dataset.lane === event.lane).classList.add("is-danger");
      warning.textContent = `機車從${laneText[event.lane]}過來，快換線！`;
      break;
    case "scooter":
      clearWarning();
      if (sameLane) {
        concludeChoice(outcomes.scooterLoss);
      } else {
        award(outcomes.scooterDodge.points, outcomes.scooterDodge.text);
      }
      break;
    case "exit":
      finish();
      break;
  }
}

function move(direction) {
  if (mode !== "road" || document.hidden) return;
  advance(performance.now());
  if (mode !== "road") return;
  run.lane = Math.max(0, Math.min(2, run.lane + direction));
  $("player-group").dataset.lane = laneNames[run.lane];
}

function showScene({ title, text, kind, options = [], next, action, meter = false }) {
  const version = ++sceneVersion;
  setMode(meter ? "cat-timer" : "event");
  $("event-title").textContent = title;
  $("event-image").hidden = true;
  const inlineIcon = document.createElement("span");
  $("event-text").replaceChildren(inlineIcon, document.createTextNode(text));
  if (kind) {
    const image = $("event-image");
    inlineIcon.textContent = artwork[kind][1] + " ";
    loadArtwork(kind).then((src) => {
      if (!src || sceneVersion !== version || !dialog.open) return;
      image.src = src;
      image.alt = title;
      image.hidden = false;
      inlineIcon.textContent = "";
    });
  }
  $("cat-warning").hidden = !meter;
  choices.replaceChildren();
  for (const [label, choose] of options) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", () => {
      if (version !== sceneVersion || button.disabled) return;
      if (meter) {
        advance(performance.now());
        if (version !== sceneVersion) return;
      }
      for (const option of choices.children) option.disabled = true;
      choose();
    });
    choices.append(button);
  }
  afterContinue = action;
  continueButton.hidden = !next;
  if (next) continueButton.textContent = next;
  if (!dialog.open) dialog.showModal();
  (choices.firstElementChild ?? (next ? continueButton : $("event-title"))).focus();
  if (meter) updateCatMeter();
  renderRoad();
  if (meter) clockAt = performance.now();
}

function resumeRoad() {
  sceneVersion++;
  afterContinue = undefined;
  dialog.close();
  $("play-heading").focus();
  renderRoad();
  setMode("road");
}

function concludeChoice(outcome, fallbackKind) {
  const { title, text, points, kind = fallbackKind, cause, description } = outcome;
  if (points !== undefined) award(points, text);
  showScene({
    title,
    text: points === undefined ? text : `${text} +${points}`,
    kind,
    next: cause ? "查看結果" : "繼續逛",
    action: cause ? () => finish(cause, description) : resumeRoad,
  });
}

function openCat() {
  showScene({
    ...eventScenes.cat,
    options: [
      [eventChoices.pass, () => concludeChoice(outcomes.pass, "cat")],
      [eventChoices.sniff, () => startCatTimer()],
    ],
  });
}

function startCatTimer() {
  run.catTime = 0;
  showScene({
    ...eventScenes.catTimer,
    options: [
      [eventChoices.retreat, () => concludeChoice(outcomes.retreat, "cat")],
      [eventChoices.lick, () => concludeChoice(outcomes.lick, "cat")],
    ],
  });
}

function updateCatMeter() {
  const meter = $("cat-alert-meter");
  const value = Math.min(100, run.catTime / run.catLimit * 100);
  meter.value = value;
  meter.textContent = `${Math.floor(value)}%`;
  const status = $("cat-alert-status");
  const label = value >= 100 ? "已滿" : "警戒中";
  if (status.textContent !== label) status.textContent = label;
}

function openRival() {
  showScene({
    ...eventScenes.rival,
    options: [
      [eventChoices.defuse, () => concludeChoice(outcomes.defuse, "rival")],
      [eventChoices.provoke, () => concludeChoice(outcomes.provoke)],
    ],
  });
}

function highScore(difficulty) {
  let saved;
  try {
    const raw = localStorage.getItem(`ougao-best-${difficulty}`);
    if (raw !== null && /^\d+$/.test(raw)) saved = Number(raw);
  } catch {
    // The current session still keeps a personal best when storage is unavailable.
  }
  return bestScores.get(difficulty) ?? saved;
}

function finish(cause, description) {
  sceneVersion++;
  setMode("result");
  if (dialog.open) dialog.close();
  clearWarning();
  let best = highScore(run.difficulty);
  if (!cause && (best === undefined || run.score > best)) {
    best = run.score;
    bestScores.set(run.difficulty, best);
    try {
      localStorage.setItem(`ougao-best-${run.difficulty}`, String(best));
    } catch {
      // Keep the result available for replay in this tab.
    }
  }
  $("result-title").textContent = cause ? "這次沒逛完市場" : "逛完市場了";
  $("result-description").textContent = description ?? "歐告帶阿嬤平安走到市場出口。";
  $("result-fall").hidden = !objects[cause]?.obstacle;
  $("result-difficulty").textContent = levels[run.difficulty].label;
  $("result-score").textContent = run.score;
  $("best-score").textContent = best ?? "—";
  showScreen("result-screen");
  $("result-title").focus();
}

const guide = $("guide-dialog");
$("guide-button").addEventListener("click", () => {
  guide.showModal();
  $("guide-title").focus();
});

for (const button of document.querySelectorAll("[data-difficulty]")) {
  button.addEventListener("click", () => startGame(button.dataset.difficulty));
}

$("move-left").addEventListener("click", () => move(-1));
$("move-right").addEventListener("click", () => move(1));
$("retry").addEventListener("click", () => startGame(run.difficulty));
$("choose-difficulty").addEventListener("click", () => {
  ++sceneVersion;
  setMode("start");
  showScreen("start-screen");
  document.querySelector("[data-difficulty]").focus();
});
continueButton.addEventListener("click", () => {
  const action = afterContinue;
  afterContinue = undefined;
  if (action) action();
});
dialog.addEventListener("cancel", (event) => event.preventDefault());
document.addEventListener("keydown", (event) => {
  if (mode !== "road" || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
  event.preventDefault();
  if (!event.repeat) move(event.key === "ArrowLeft" ? -1 : 1);
});
document.addEventListener("visibilitychange", () => setMode(mode));

const dog = document.querySelector(".player-ougao");
dog.textContent = artwork.dog[1];
dog.style.cssText = "display: grid; place-items: end center; font-size: clamp(1.4rem, 6vw, 2.8rem)";
loadArtwork("dog").then((src) => {
  if (!src) return;
  dog.textContent = "";
  dog.style.setProperty("--ougao-art", `url("${src}")`);
});

