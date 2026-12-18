const assetCategories = [
  ["Glassware", "#aef7c1"],
  ["Reagent and sample bottles", "#67bbfa"],
  ["Laboratory tools", "#ffce83"],
  ["Instruments", "#c3a8ff"],
  ["Laboratory infrastructure", "#53d8cb"]
];
const featured = ["027","016","038","054","058","063","067","080","084","087","096","111"];
const legend = document.querySelector("#asset-legend");
const gallery = document.querySelector("#asset-gallery");
const reset = document.querySelector("#catalog-reset");
const more = document.querySelector("#catalog-more");
const dialog = document.querySelector("#asset-dialog");
let activeCategory = null;
let expanded = false;
let cumulative = 0;
const stops = [];

for (const [index, [label, color]] of assetCategories.entries()) {
  const count = labAssets.filter(asset => asset[2] === index).length;
  const start = cumulative / labAssets.length * 100;
  cumulative += count;
  const end = cumulative / labAssets.length * 100;
  stops.push(color + " " + start + "% " + end + "%");
  const button = document.createElement("button");
  button.type = "button";
  button.style.setProperty("--swatch", color);
  const name = document.createElement("span");
  name.textContent = label;
  const total = document.createElement("strong");
  total.textContent = count;
  const share = document.createElement("span");
  share.className = "asset-share";
  share.textContent = (count / labAssets.length * 100).toFixed(1) + "%";
  button.append(name, total, share);
  button.addEventListener("click", () => {
    activeCategory = activeCategory === index ? null : index;
    expanded = false;
    renderCatalog();
  });
  legend.append(button);
}
document.querySelector(".donut").style.setProperty("--segments", stops.join(","));

function renderCatalog() {
  const collection = activeCategory === null ? labAssets : labAssets.filter(asset => asset[2] === activeCategory);
  const visible = activeCategory !== null || expanded
    ? collection
    : featured.map(id => labAssets.find(asset => asset[0] === id));
  const label = activeCategory === null ? "Asset collection" : assetCategories[activeCategory][0];
  document.querySelector("#catalog-title").textContent = label;
  document.querySelector("#catalog-status").textContent = visible.length === collection.length
    ? collection.length + " assets"
    : visible.length + " featured models from " + collection.length + " assets";
  document.querySelector("#donut-value").textContent = collection.length;
  document.querySelector("#donut-label").textContent = activeCategory === null ? "assets" : "selected";
  reset.setAttribute("aria-pressed", String(activeCategory === null));
  for (const [index, button] of Array.from(legend.children).entries()) {
    button.setAttribute("aria-pressed", String(activeCategory === index));
  }
  more.hidden = activeCategory !== null;
  more.textContent = expanded ? "Show featured assets" : "Show all " + labAssets.length + " assets";

  const cards = visible.map(([id, name, category]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "asset-card";
    button.style.setProperty("--swatch", assetCategories[category][1]);
    const image = new Image();
    image.loading = "lazy";
    image.alt = "";
    image.src = "assets/catalog/" + id + ".webp";
    const title = document.createElement("span");
    title.textContent = name;
    button.append(image, title);
    button.addEventListener("click", () => {
      document.querySelector("#asset-dialog-category").textContent = assetCategories[category][0];
      document.querySelector("#asset-dialog-title").textContent = name;
      const preview = document.querySelector("#asset-dialog-image");
      preview.src = image.src;
      preview.alt = name;
      dialog.showModal();
    });
    return button;
  });
  gallery.replaceChildren(...cards);
}

reset.addEventListener("click", () => {
  activeCategory = null;
  expanded = false;
  renderCatalog();
});
more.addEventListener("click", () => {
  expanded = !expanded;
  renderCatalog();
  if (!expanded) document.querySelector(".catalog-toolbar").scrollIntoView({block:"start"});
});
dialog.addEventListener("click", event => { if (event.target === dialog) dialog.close(); });
renderCatalog();
