const STORAGE_KEY = "little-wishes-tree-v1";
const MAX_WISHES = 36;
const MAX_DECORATIONS = 60;
const MAX_WISH_LENGTH = 120;
const MAX_NAME_LENGTH = 32;

const form = document.querySelector("#wish-form");
const wishInput = document.querySelector("#wish-input");
const nameInput = document.querySelector("#name-input");
const charCount = document.querySelector("#char-count");
const formMessage = document.querySelector("#form-message");
const ornaments = document.querySelector("#ornaments");
const decorationLayer = document.querySelector("#decorations");
const decorationButtons = [...document.querySelectorAll(".decoration-option")];
const decorationCount = document.querySelector("#decoration-count");
const decorationMessage = document.querySelector("#decoration-message");
const cancelDecoration = document.querySelector("#cancel-decoration");
const placementTarget = document.querySelector("#tree-placement-target");
const treeScene = document.querySelector(".tree-scene");
const treeSvg = document.querySelector("#christmas-tree");
const treeDescription = document.querySelector("#tree-description");
const treeInstruction = document.querySelector("#tree-instruction");
const wishCount = document.querySelector("#wish-count");
const popover = document.querySelector("#wish-popover");
const popoverWish = document.querySelector("#popover-wish");
const popoverAuthor = document.querySelector("#popover-author");
const closePopover = document.querySelector("#close-popover");
const svgNamespace = "http://www.w3.org/2000/svg";
const ornamentColors = ["#f3c878", "#d99781", "#adc9d1", "#c5a6d4", "#e8d89c", "#e9a1a1"];
const decorationNames = {
  light: "light",
  garland: "garland",
  bauble: "bauble",
  star: "star",
  snowman: "snowman",
  gift: "gift",
  fireworks: "fireworks"
};

const starterWishes = [
  { text: "More kindness, everywhere.", name: "A fellow dreamer" },
  { text: "A cozy home for everyone.", name: "M." },
  { text: "May the little things feel big.", name: "Someone hopeful" },
  { text: "A year full of second chances.", name: "Jules" },
  { text: "Warm hearts and brighter days.", name: "A winter wish" }
];

function validWish(wish) {
  return wish &&
    typeof wish.id === "string" &&
    typeof wish.text === "string" &&
    wish.text.trim().length > 0 &&
    wish.text.length <= MAX_WISH_LENGTH &&
    typeof wish.name === "string" &&
    wish.name.length <= MAX_NAME_LENGTH;
}

function validDecoration(decoration) {
  return decoration &&
    typeof decoration.id === "string" &&
    Object.prototype.hasOwnProperty.call(decorationNames, decoration.type) &&
    Number.isFinite(decoration.x) &&
    Number.isFinite(decoration.y) &&
    decoration.x >= 80 &&
    decoration.x <= 420 &&
    decoration.y >= 55 &&
    decoration.y <= 550;
}

function readTreeData() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) {
      return {
        wishes: starterWishes.map((wish) => ({ ...wish, id: crypto.randomUUID() })),
        decorations: []
      };
    }

    const parsed = JSON.parse(stored);
    if (Array.isArray(parsed)) {
      return { wishes: parsed.filter(validWish).slice(0, MAX_WISHES), decorations: [] };
    }
    if (!parsed || !Array.isArray(parsed.wishes) || !Array.isArray(parsed.decorations)) {
      throw new Error("Saved tree data has an invalid shape.");
    }
    return {
      wishes: parsed.wishes.filter(validWish).slice(0, MAX_WISHES),
      decorations: parsed.decorations.filter(validDecoration).slice(0, MAX_DECORATIONS)
    };
  } catch (error) {
    console.error("Could not load saved tree data.", error);
    formMessage.textContent = "Your saved tree couldn't be loaded. You can still add wishes and decorations.";
    return {
      wishes: starterWishes.map((wish) => ({ ...wish, id: crypto.randomUUID() })),
      decorations: []
    };
  }
}

const savedTree = readTreeData();
let wishes = savedTree.wishes;
let decorations = savedTree.decorations;
let activeDecoration = null;
let keyboardPlacementIndex = 0;

function saveTreeData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 2, wishes, decorations }));
    return true;
  } catch (error) {
    console.error("Could not save tree data.", error);
    return false;
  }
}

function svgElement(name, attributes = {}) {
  const element = document.createElementNS(svgNamespace, name);
  Object.entries(attributes).forEach(([attribute, value]) => element.setAttribute(attribute, String(value)));
  return element;
}

function ornamentPosition(index, total) {
  const ySlots = [188, 236, 280, 318, 353, 389, 423, 455, 478, 438, 374, 299];
  const y = ySlots[index % ySlots.length];
  const layerHalfWidth = Math.max(34, Math.min(140, (y - 65) * 0.39));
  const level = Math.floor(index / ySlots.length);
  const direction = index % 2 === 0 ? -1 : 1;
  const fraction = (Math.floor(index / 2) + level * 1.6) / Math.max(1, Math.ceil(total / 2));
  const x = 250 + direction * layerHalfWidth * Math.min(.86, .22 + fraction * .68);
  return { x, y };
}

function showWish(wish, ornament) {
  popoverWish.textContent = `“${wish.text}”`;
  popoverAuthor.textContent = wish.name ? `— ${wish.name}` : "— a little wish";
  popover.hidden = false;
  ornaments.querySelectorAll(".wish-ornament").forEach((item) => item.setAttribute("aria-expanded", String(item === ornament)));
  closePopover.focus();
}

function renderWishes() {
  ornaments.replaceChildren();
  wishes.forEach((wish, index) => {
    const { x, y } = ornamentPosition(index, wishes.length);
    const radius = 11 + (index % 3);
    const color = ornamentColors[index % ornamentColors.length];
    const group = svgElement("g", {
      class: "wish-ornament",
      tabindex: "0",
      role: "button",
      "aria-label": `Read wish: ${wish.text}${wish.name ? `, from ${wish.name}` : ""}`,
      "aria-expanded": "false",
      transform: `translate(${x} ${y})`
    });
    const title = svgElement("title");
    title.textContent = `Wish from ${wish.name || "a visitor"}: ${wish.text}`;
    group.append(
      title,
      svgElement("circle", { class: "bauble-glow", r: radius + 8, fill: color, filter: "url(#soft-glow)" }),
      svgElement("circle", { r: radius, fill: color, stroke: "#fff4d1", "stroke-opacity": ".75", "stroke-width": "1.2" }),
      svgElement("ellipse", { cx: -radius * .3, cy: -radius * .3, rx: radius * .22, ry: radius * .4, fill: "#fff9e7", opacity: ".72" }),
      svgElement("rect", { x: -3, y: -radius - 3, width: 6, height: 4, rx: 1, fill: "#f7e6bd" })
    );
    group.addEventListener("click", () => {
      if (!activeDecoration) showWish(wish, group);
    });
    group.addEventListener("keydown", (event) => {
      if (!activeDecoration && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        showWish(wish, group);
      }
    });
    ornaments.append(group);
  });
}

function renderDecoration(decoration, index) {
  const color = ornamentColors[index % ornamentColors.length];
  const group = svgElement("g", {
    class: "tree-decoration",
    "data-type": decoration.type,
    transform: `translate(${decoration.x} ${decoration.y})`,
    "aria-label": `Added ${decoration.type}`
  });
  const title = svgElement("title");
  title.textContent = `Added ${decoration.type}`;
  group.append(title);

  if (decoration.type === "light") {
    group.append(
      svgElement("circle", { class: "decoration-glow", r: 12, fill: "#f8e6a5", filter: "url(#soft-glow)" }),
      svgElement("rect", { x: -2, y: -7, width: 4, height: 3, rx: 1, fill: "#f7e6bd" }),
      svgElement("circle", { r: 4.5, fill: "#fff0a8" })
    );
  } else if (decoration.type === "bauble") {
    group.append(
      svgElement("circle", { class: "decoration-glow", r: 16, fill: color, filter: "url(#soft-glow)" }),
      svgElement("rect", { x: -3, y: -11, width: 6, height: 4, rx: 1, fill: "#f7e6bd" }),
      svgElement("circle", { r: 8, fill: color, stroke: "#fff4d1", "stroke-width": 1 }),
      svgElement("ellipse", { class: "decoration-shine", cx: -2.5, cy: -2.5, rx: 1.8, ry: 3 })
    );
  } else if (decoration.type === "star") {
    group.append(
      svgElement("circle", { class: "decoration-glow", r: 19, fill: "#f8e6a5", filter: "url(#soft-glow)" }),
      svgElement("path", { d: "M0-13 3-4 12-4 5 1 8 10 0 5-8 10-5 1-12-4-3-4Z" })
    );
  } else if (decoration.type === "snowman") {
    group.append(
      svgElement("path", { d: "M-8 2-15-3M8 2l7-5", fill: "none", stroke: "#9b704d", "stroke-width": 2, "stroke-linecap": "round" }),
      svgElement("circle", { cy: 7, r: 9, fill: "#f5efe0", stroke: "#c5d5cf", "stroke-width": 1 }),
      svgElement("circle", { cy: -6, r: 6.5, fill: "#fffaf0", stroke: "#c5d5cf", "stroke-width": 1 }),
      svgElement("circle", { cx: -2, cy: -8, r: 1, fill: "#33444a" }),
      svgElement("circle", { cx: 2, cy: -8, r: 1, fill: "#33444a" }),
      svgElement("path", { d: "M-1-5 7-3-1-2Z", fill: "#e99555" }),
      svgElement("path", { d: "M-6-1Q0 2 6-1L5 2Q0 5-5 2Z", fill: "#bd6259" }),
      svgElement("rect", { x: -6, y: -15, width: 12, height: 3, rx: 1, fill: "#bd6259" }),
      svgElement("rect", { x: -4, y: -22, width: 8, height: 8, rx: 1, fill: "#26383a" })
    );
  } else if (decoration.type === "gift") {
    group.append(
      svgElement("rect", { x: -10, y: -7, width: 20, height: 16, rx: 2, fill: "#bd6259", stroke: "#f2d394", "stroke-width": 1 }),
      svgElement("rect", { x: -12, y: -10, width: 24, height: 5, rx: 2, fill: "#d98a68" }),
      svgElement("path", { d: "M0-10V9M-10-1H10M0-10C-10-19-12-8-3-8M0-10C10-19 12-8 3-8", fill: "none", stroke: "#f2d394", "stroke-width": 2, "stroke-linecap": "round" })
    );
  } else if (decoration.type === "fireworks") {
    group.append(
      svgElement("circle", { class: "decoration-glow", r: 20, fill: "#d8a6d9", filter: "url(#soft-glow)" }),
      svgElement("path", { d: "M0-16V-8M0 8V16M-16 0H-8M8 0H16M-11-11l6 6m10 0 6-6m-22 22 6-6m10 0 6 6", fill: "none", stroke: "#f2d394", "stroke-width": 2, "stroke-linecap": "round" }),
      svgElement("circle", { r: 3, fill: "#fff2c2" })
    );
  } else {
    group.append(
      svgElement("path", { d: "M-32-3 Q-17 17 0 5 T32-3" }),
      svgElement("circle", { cx: -21, cy: 8, r: 2.5 }),
      svgElement("circle", { cy: 6, r: 2.5 }),
      svgElement("circle", { cx: 21, cy: 0, r: 2.5 })
    );
  }
  decorationLayer.append(group);
}

function updateCounts() {
  wishCount.textContent = `${wishes.length} ${wishes.length === 1 ? "wish" : "wishes"} · ${decorations.length} ${decorations.length === 1 ? "decoration" : "decorations"}`;
  decorationCount.textContent = `${decorations.length} added`;
}

function renderTree() {
  renderWishes();
  decorationLayer.replaceChildren();
  decorations.forEach(renderDecoration);
  updateCounts();
}

function isOnTree(x, y) {
  if (y < 55 || y > 530) return false;
  const halfWidth = y < 245
    ? (y - 45) * .4
    : y < 395
      ? 45 + (y - 245) * .47
      : 115 + (y - 395) * .27;
  return Math.abs(x - 250) <= halfWidth - 4;
}

function setActiveDecoration(type) {
  activeDecoration = type;
  decorationButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.decoration === type));
  });
  const isPlacing = type !== null;
  treeScene.classList.toggle("placing-decoration", isPlacing);
  cancelDecoration.hidden = !isPlacing;
  placementTarget.hidden = !isPlacing;
  placementTarget.setAttribute("aria-label", isPlacing
    ? `Place ${decorationNames[type]} on the tree`
    : "Place selected decoration on the tree");
  treeDescription.textContent = isPlacing
    ? `Selected ${decorationNames[type]}. Click a branch to place it, or press Enter while the tree is focused.`
    : "Click a glowing ornament to read its wish. Choose a decoration and click the tree to place it.";
  treeInstruction.innerHTML = isPlacing
    ? `<span aria-hidden="true">✧</span> Tap the tree to place a ${decorationNames[type]}`
    : '<span aria-hidden="true">✧</span> Tap a light to read a wish';
  decorationMessage.textContent = isPlacing
    ? `Tap a branch to place your ${decorationNames[type]}.`
    : "Choose a decoration, then tap a spot on the tree.";
  if (isPlacing) treeSvg.scrollIntoView({ behavior: "smooth", block: "center" });
}

function placeFromPointer(event) {
  const point = treeSvg.createSVGPoint();
  if (event.clientX === 0 && event.clientY === 0) {
    point.x = 250;
    point.y = 310;
  } else {
    point.x = event.clientX;
    point.y = event.clientY;
    const svgPoint = point.matrixTransform(treeSvg.getScreenCTM().inverse());
    placeDecoration(svgPoint.x, svgPoint.y);
    return;
  }
  placeDecoration(point.x, point.y);
}

function placeDecoration(x, y) {
  if (!activeDecoration) return;
  if (!isOnTree(x, y)) {
    decorationMessage.textContent = "Choose a spot on the tree branches to place that.";
    return;
  }
  if (decorations.length >= MAX_DECORATIONS) {
    decorationMessage.textContent = "The tree is full of sparkle for now.";
    return;
  }

  const decoration = { id: crypto.randomUUID(), type: activeDecoration, x: Math.round(x), y: Math.round(y) };
  decorations = [...decorations, decoration];
  if (!saveTreeData()) {
    decorations = decorations.slice(0, -1);
    decorationMessage.textContent = "This browser couldn't save that decoration. Check your storage settings and try again.";
    return;
  }
  renderTree();
  decorationMessage.textContent = `Your ${decoration.type} is glowing on the tree. Place another or choose Done placing.`;
}

decorationButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const type = button.dataset.decoration;
    setActiveDecoration(activeDecoration === type ? null : type);
  });
});

cancelDecoration.addEventListener("click", () => setActiveDecoration(null));

treeSvg.addEventListener("click", (event) => {
  if (!activeDecoration) return;
  placeFromPointer(event);
});

placementTarget.addEventListener("click", placeFromPointer);

treeSvg.addEventListener("keydown", (event) => {
  if (!activeDecoration || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault();
  const columns = [205, 230, 250, 270, 295];
  const rows = [220, 290, 360, 430, 490];
  const x = columns[keyboardPlacementIndex % columns.length];
  const y = rows[Math.floor(keyboardPlacementIndex / columns.length) % rows.length];
  keyboardPlacementIndex += 1;
  placeDecoration(x, y);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && activeDecoration) setActiveDecoration(null);
});

wishInput.addEventListener("input", () => {
  charCount.textContent = `${wishInput.value.length} / ${MAX_WISH_LENGTH}`;
  formMessage.textContent = "";
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = wishInput.value.trim();
  const name = nameInput.value.trim();
  if (!text) {
    formMessage.textContent = "Write a little wish before adding it to the tree.";
    wishInput.focus();
    return;
  }
  if (text.length > MAX_WISH_LENGTH || name.length > MAX_NAME_LENGTH) {
    formMessage.textContent = "That wish or name is a little too long.";
    return;
  }
  if (wishes.length >= MAX_WISHES) {
    formMessage.textContent = "The tree is full of light for now. Come back soon!";
    return;
  }

  const newWish = { id: crypto.randomUUID(), text, name };
  wishes = [...wishes, newWish];
  if (!saveTreeData()) {
    wishes = wishes.slice(0, -1);
    formMessage.textContent = "This browser couldn't save your wish. Check your storage settings and try again.";
    return;
  }
  renderTree();
  form.reset();
  charCount.textContent = `0 / ${MAX_WISH_LENGTH}`;
  formMessage.textContent = "Your wish is glowing on the tree ✨";
  wishInput.focus();
  const newOrnament = ornaments.lastElementChild;
  if (newOrnament) showWish(newWish, newOrnament);
});

closePopover.addEventListener("click", () => {
  popover.hidden = true;
  ornaments.querySelectorAll(".wish-ornament").forEach((item) => item.setAttribute("aria-expanded", "false"));
});

document.addEventListener("click", (event) => {
  if (!popover.hidden && !popover.contains(event.target) && !event.target.closest(".wish-ornament")) {
    popover.hidden = true;
    ornaments.querySelectorAll(".wish-ornament").forEach((item) => item.setAttribute("aria-expanded", "false"));
  }
});

renderTree();
