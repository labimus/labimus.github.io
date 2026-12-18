const tasks = [
  ["Balance preparation and taring", "sim-101", "Open the balance door, place the boat, close the door, tare, and reopen the door.", "procedure continuous revo2 quant"],
  ["Powder scooping and weighing", "sim-102", "Grasp the bottle, pick up the spatula, scoop and shake, return the bottle and spatula, and close the balance door.", "procedure revo2 quant"],
  ["Funnel installation", "sim-103", "Grasp the funnel, align and install it.", "procedure revo2"],
  ["Solid transfer", "sim-104", "Open the balance door, grasp the boat, pour through the funnel, return the boat, and close the door.", "procedure revo2"],
  ["Transport between workstations", "sim-105", "Grasp the container, carry it between workstations, and place it at the destination.", "procedure revo2"],
  ["Pipetting", "sim-106", "Grasp the pipette, aspirate, dispense, and return the pipette.", "procedure continuous revo3"],
  ["Funnel removal", "sim-107", "Support the flask, then remove and place the funnel.", "procedure revo2"],
  ["Bimanual handover", "sim-108", "Grasp with the left hand, hand over, and place with the right hand.", "procedure continuous revo2"],
  ["Stirrer setup", "sim-109", "Set the stirring speed, then press the knob to start the stirrer.", "procedure revo3 quant"],
  ["Lab bench cleanup", "sim-110", "Pick up and return tools, then wipe the benchtop.", "procedure revo2"],
  ["Balance-door opening", "atomic-101a", "Open the closed balance door, exceed the 0.11 m door-joint threshold within 25 s.", "atomic hand-revo2"],
  ["Boat grasping and placement", "atomic-101b", "Grasp the weighing boat and place it in the target pan region, maintain placement with 2 cm hand clearance within 10 s (15 mm precision tolerance).", "atomic hand-revo2"],
  ["Tare-button interaction", "atomic-101d", "Reach the balance tare button, press past the -0.35 mm joint threshold within 25 s.", "atomic hand-revo2"],
  ["Funnel grasping", "atomic-103a", "Grasp the funnel with the right hand, lift at least 2 cm, and hold stably (10 s horizon).", "atomic hand-revo2"],
  ["Pipette grasping", "atomic-106a", "Acquire the pipette from its holder with the right hand, lift at least 2 cm, and hold stably (10 s horizon).", "atomic hand-revo3"],
  ["Preheld-pipette aspiration", "atomic-106b", "With the pipette preheld, press and release the plunger within the source region (30 s horizon).", "atomic hand-revo3"],
  ["Pipette return", "atomic-106d", "Return the held pipette to its holder, release with 2 cm clearance, and maintain placement (30 s horizon).", "atomic hand-revo3"],
  ["Flask grasping", "atomic-108a", "Grasp the reaction flask with the left hand, lift at least 2 cm, and hold stably (10 s horizon).", "atomic hand-revo2"],
  ["Stirrer setup", "atomic-109", "Adjust the stirring speed toward 300 ± 20 rpm, then press the knob past the -3 mm start threshold (10 s horizon).", "atomic hand-revo3"]
];

function selectButton(button, group) {
  for (const option of group) option.setAttribute("aria-pressed", String(option === button));
}

function selectVideo(video, clip, label) {
  video.pause();
  if (clip.startsWith("atomic-")) {
    video.removeAttribute("poster");
    video.preload = "metadata";
  } else {
    video.poster = `assets/${clip}.webp`;
  }
  video.src = `assets/${clip}.mp4`;
  video.setAttribute("aria-label", label);
  video.load();
}

const taskList = document.querySelector("#task-list");
const taskVideo = document.querySelector("#task-video");
function taskBadges(tags = "") {
  const labels = ["Simulation"];
  if (tags.includes("atomic")) labels.push("Atomic");
  if (tags.includes("revo2")) labels.push("Revo 2");
  if (tags.includes("revo3")) labels.push("Revo 3");
  if (tags.includes("quant")) labels.push("Quantitative");
  return labels;
}
function renderBadges(tags) {
  const box = document.querySelector("#task-badges");
  box.replaceChildren(...taskBadges(tags).map((label) => { const badge = document.createElement("span"); badge.textContent = label; return badge; }));
}
let procIdx = 0;
let atomicIdx = 0;
for (const [index, [title, clip, detail, tags = ""]] of tasks.entries()) {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-pressed", String(index === 0));
  button.setAttribute("aria-controls", "task-video");
  const isAtomic = tags.split(" ").includes("atomic");
  const displayIdx = isAtomic ? ++atomicIdx : ++procIdx;
  const number = document.createElement("span");
  number.textContent = String(displayIdx).padStart(2, "0");
  number.setAttribute("aria-hidden", "true");
  button.append(number, title);
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    selectButton(button, taskList.children);
    selectVideo(taskVideo, clip, title);
    document.querySelector("#task-name").textContent = title;
    document.querySelector("#task-detail").textContent = detail;
    document.querySelector("#clip-kind").textContent = isAtomic ? "ATOMIC TASK · SIMULATION" : "SIMULATION REPLAY";
    renderBadges(tags);
    updateCheckpoints(detail);
  });
  taskList.append(button);
}

// Landmark fits in normalized, uncropped source-image coordinates.
// A projective fit corrects camera roll and perspective as well as scale/offset.
// Both photographs and renders use the same safe crop; never stretch to 16:10.
const sceneAlign = {
  bench: [0.9452792, -0.0920522, 0.0590252, -0.0207911, 0.9315866, -0.0306324, -0.036278, -0.1774386],
  hood: [0.7766431, -0.2049729, 0.1082741, -0.014706, 0.6750715, 0.0544332, 0.0030782, -0.3815109]
};
let activeScene = "bench";
function applySceneAlign(scene = activeScene) {
  activeScene = scene;
  const real = document.querySelector("#real-scene");
  const gs = document.querySelector("#gs-scene");
  const viewport = real.closest(".scene-grid");
  const width = viewport.clientWidth;
  const height = width * 9 / 16;
  // Per-scene safe crops keep every viewport corner inside the render border.
  const zoom = scene === "hood" ? 1.34 : 1.16;
  const left = (viewport.clientWidth - width * zoom) / 2;
  const top = (viewport.clientHeight - height * zoom) / 2;
  for (const img of [real, gs]) {
    img.style.width = `${width}px`;
    img.style.height = `${height}px`;
  }
  real.style.transform = `translate(${left}px, ${top}px) scale(${zoom})`;
  const [a, b, c, d, e, f, g, h] = sceneAlign[scene];
  // Convert normalized homography to CSS pixel coordinates, then apply crop.
  gs.style.transform = `translate(${left}px, ${top}px) scale(${zoom}) matrix3d(${a},${d * height / width},0,${g / width},${b * width / height},${e},0,${h / height},0,0,1,0,${c * width},${f * height},0,1)`;
}
applySceneAlign("bench");
new ResizeObserver(() => applySceneAlign()).observe(document.querySelector(".compare-wrap .scene-grid"));
const sceneButtons = document.querySelectorAll("[data-scene]");
for (const button of sceneButtons) {
  button.addEventListener("click", () => {
    selectButton(button, sceneButtons);
    const scene = button.dataset.scene;
    const label = scene === "bench" ? "bench" : "fume hood";
    const real = document.querySelector("#real-scene");
    const reconstructed = document.querySelector("#gs-scene");
    real.src = `assets/real-${scene}.webp`;
    real.alt = `Photograph of the laboratory ${label}`;
    reconstructed.src = `assets/gs-${scene}.webp`;
    reconstructed.alt = `3D Gaussian Splatting reconstruction of the ${label}`;
    applySceneAlign(scene);
  });
}

for (const panel of document.querySelectorAll(".trial-gallery .trial-panel")) {
  const buttons = panel.querySelectorAll("[data-trial]");
  const video = panel.querySelector("video");
  const title = panel.querySelector("h3").textContent;
  for (const button of buttons) {
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-pressed") === "true") return;
      selectButton(button, buttons);
      selectVideo(video, `real-${button.dataset.trial}`, `${title}, ${button.textContent}`);
    });
  }
}

const sceneVideo = document.querySelector("#scene-video");
const motion = document.querySelector("#motion");
const rolloutButtons = document.querySelectorAll("[data-rollout]");
for (const button of rolloutButtons) {
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    const wasPlaying = !sceneVideo.paused;
    selectButton(button, rolloutButtons);
    sceneVideo.pause();
    sceneVideo.poster = `assets/sim-${button.dataset.rollout}.webp`;
    sceneVideo.src = `assets/sim-${button.dataset.rollout}.mp4`;
    sceneVideo.setAttribute("aria-label", `${button.textContent} in a 3D Gaussian Splatting scene`);
    document.querySelector("#scene-rollout-title").textContent = `3DGS SCENE · ${button.textContent.toUpperCase()}`;
    sceneVideo.load();
    motion.textContent = "Play";
    if (wasPlaying) playScene();
  });
}
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
function playScene() {
  sceneVideo.play().catch(() => { motion.textContent = "Play"; });
}
sceneVideo.addEventListener("playing", () => { motion.textContent = "Pause"; });
sceneVideo.addEventListener("pause", () => { motion.textContent = "Play"; });
motion.addEventListener("click", () => { if (sceneVideo.paused) playScene(); else sceneVideo.pause(); });
reducedMotion.addEventListener("change", (event) => { if (event.matches) sceneVideo.pause(); });


document.addEventListener("play", (event) => {
  for (const video of document.querySelectorAll("video")) {
    if (video !== event.target && !video.paused) video.pause();
  }
}, true);


// v0 interaction enhancements
const filters = document.querySelectorAll("#task-filters [data-filter]");
const filterEmpty = document.querySelector("#filter-empty");
function applyFilter(filter) {
  let visible = 0;
  let firstVisible = null;
  let activeHidden = false;
  for (const button of taskList.children) {
    const tokens = (button.dataset.tags || "").split(/\s+/).filter(Boolean);
    const show = filter === "all" ? tokens.includes("procedure") : tokens.includes(filter);
    button.hidden = !show;
    if (show) {
      visible++;
      if (!firstVisible) firstVisible = button;
    } else if (button.getAttribute("aria-pressed") === "true") {
      activeHidden = true;
    }
  }
  filterEmpty.hidden = visible !== 0;
  if (activeHidden && firstVisible) firstVisible.click();
}
for (const filter of filters) filter.addEventListener("click", () => {
  selectButton(filter, filters);
  for (const f of filters) f.classList.toggle("active", f === filter);
  applyFilter(filter.dataset.filter);
});
for (const [index, task] of tasks.entries()) taskList.children[index].dataset.tags = task[3] || "";
function updateCheckpoints(detail) { const list = document.querySelector("#checkpoints"); list.replaceChildren(); detail.split(",").forEach((step, index) => { const item = document.createElement("li"); const number = document.createElement("span"); number.className = "step-idx"; number.textContent = String(index + 1).padStart(2, "0"); const text = document.createElement("span"); const clean = step.trim().replace(/^(?:and|then)\s+/i, ""); text.textContent = clean.charAt(0).toUpperCase() + clean.slice(1); item.append(number, text); list.append(item); }); }
updateCheckpoints(tasks[0][2]);
renderBadges(tasks[0][3] || "");
applyFilter("all");
const originalTaskClick = taskList;
taskList.addEventListener("click", (event) => { const button = event.target.closest("button"); if (!button) return; const index = [...taskList.children].indexOf(button); if (index >= 0) updateCheckpoints(tasks[index][2]); });
const range = document.querySelector("#compare-range");
function updateCompare() { const value = range.value; document.querySelector(".compare-wrap .scene-grid .after").style.clipPath = `inset(0 0 0 ${value}%)`; document.querySelector(".compare-wrap .compare-line").style.left = `${value}%`; }
range.addEventListener("input", updateCompare); updateCompare();
for (const button of sceneButtons) button.addEventListener("click", () => { range.value = 50; updateCompare(); });
const leader = document.querySelector("#leaderboard-table"); const leaderChart = document.querySelector("#leader-chart"); const tabs = document.querySelectorAll(".leader-tabs button"); const sourceTables = [...document.querySelectorAll("#evaluation .result-tables table, #transfer table")];
function renderLeaderChart(table, index) {
  leaderChart.replaceChildren();
  const rows = [...table.tBodies[0].rows];
  const headers = [...table.tHead.rows[0].cells].map(cell => cell.textContent.trim());
  let labels = [], values = [], metric = '';
  const number = (cell) => { const match = cell?.textContent.match(/-?\d+(?:\.\d+)?/); return match ? Number(match[0]) : NaN; };
  if (index === 0) { labels = headers.slice(2); values = labels.map((_, column) => rows.reduce((sum, row) => sum + number(row.cells[column + 2]), 0) / rows.length); metric = 'Atomic computed mean'; }
  else if (index === 1 || index === 2) { labels = rows.map(row => row.cells[0].textContent.trim()); const column = headers.findIndex(header => /precision pass/i.test(header)); values = rows.map(row => number(row.cells[column])); metric = 'Precision pass (%)'; }
  else if (index === 4) { labels = rows.map(row => row.cells[0].textContent.trim().split(' ').slice(0, 2).join(' ')); const column = headers.findIndex(header => /real\s*\+\s*sim/i.test(header)); values = rows.map(row => number(row.cells[column])); metric = 'Real + sim (%)'; }
  else { labels = rows.map(row => row.cells[0].textContent.trim()); const column = headers.findIndex(header => /bimanual handover/i.test(header)); values = rows.map(row => number(row.cells[column])); metric = 'Bimanual handover (%)'; }
  const max = Math.max(...values.filter(Number.isFinite), 1), ns = 'http://www.w3.org/2000/svg';
  const title = document.createElementNS(ns, 'text'); title.setAttribute('x', '20'); title.setAttribute('y', '20'); title.textContent = `${metric}`; leaderChart.append(title);
  values.forEach((val, i) => { const y = 36 + i * 34, barW = Math.max(0, Number.isFinite(val) ? val / max * 430 : 0); const label = document.createElementNS(ns, 'text'); label.setAttribute('x', '190'); label.setAttribute('y', String(y + 20)); label.setAttribute('text-anchor', 'end'); label.textContent = labels[i] ?? ''; const bar = document.createElementNS(ns, 'rect'); bar.setAttribute('x', '200'); bar.setAttribute('y', String(y)); bar.setAttribute('width', String(barW)); bar.setAttribute('height', '20'); const value = document.createElementNS(ns, 'text'); value.setAttribute('x', String(200 + barW + 8)); value.setAttribute('y', String(y + 15)); value.textContent = Number.isFinite(val) ? `${val.toFixed(1)}%` : '-'; leaderChart.append(label, bar, value); });
  leaderChart.setAttribute('viewBox', `0 0 720 ${36 + values.length * 34}`);
}
function renderLeader(index) {
  leader.replaceChildren();
  const indices = index === 1 ? [1, 2] : [index];
  const tables = indices.map(tableIndex => {
    const source = sourceTables[tableIndex];
    if (!source) return null;

    const table = source.cloneNode(true);
    table.removeAttribute('id');
    const isRealRobot = tableIndex === 4;
    if (isRealRobot) {
      for (const row of table.tBodies[0].rows) {
        const cells = [...row.cells].slice(1);
        const values = cells.map(cell => Number(cell.textContent.match(/-?\d+(?:\.\d+)?/)?.[0]));
        const max = Math.max(...values.filter(Number.isFinite));
        cells.forEach((cell, i) => {
          if (Number.isFinite(values[i]) && values[i] === max) cell.classList.add('max-cell');
        });
      }
    }
    [...table.tHead.rows[0].cells].forEach((head, column) => {
      head.addEventListener('click', () => sortLeader(table, column, head, isRealRobot));
    });
    leader.append(table);
    return table;
  });
  const chartTable = tables[index === 1 ? 1 : 0];
  if (chartTable) renderLeaderChart(chartTable, index);
}
function sortLeader(table, col, head, isRealRobot) { const body = table.tBodies[0]; const rows = [...body.rows]; const dir = head.dataset.dir === "desc" ? "asc" : "desc"; head.dataset.dir = dir; rows.sort((a,b) => { const avMatch = a.cells[col]?.textContent.match(/-?\d+(?:\.\d+)?/); const bvMatch = b.cells[col]?.textContent.match(/-?\d+(?:\.\d+)?/); const av = avMatch ? Number(avMatch[0]) : NaN; const bv = bvMatch ? Number(bvMatch[0]) : NaN; if (Number.isNaN(av)) return 1; if (Number.isNaN(bv)) return -1; return dir === "asc" ? av-bv : bv-av; }); rows.forEach(r => body.append(r));
  if (isRealRobot) {
    table.querySelectorAll("td").forEach(td => td.classList.remove("max-cell"));
    const values = rows.map((r) => { const match = r.cells[col]?.textContent.match(/-?\d+(?:\.\d+)?/); return match ? Number(match[0]) : NaN; });
    const finite = values.filter(Number.isFinite);
    const max = finite.length ? Math.max(...finite) : NaN;
    rows.forEach((r, i) => { if (values[i] === max) r.cells[col].classList.add("max-cell"); });
  }
  head.textContent = head.textContent.replace(/[\u25b2\u25bc]$/, "") + (dir === "asc" ? " \u25b2" : " \u25bc"); }
tabs.forEach((tab, i) => tab.addEventListener("click", () => { selectButton(tab, tabs); tabs.forEach((t) => { t.classList.toggle("active", t === tab); t.setAttribute("aria-selected", String(t === tab)); }); renderLeader([0, 1, 3, 4][i]); })); renderLeader(0);
