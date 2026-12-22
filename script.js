const menuToggle = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");

if (menuToggle && siteNav) {
  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.querySelector(".sr-only").textContent = isOpen ? "메뉴 열기" : "메뉴 닫기";
    siteNav.classList.toggle("is-open", !isOpen);
  });

  siteNav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.querySelector(".sr-only").textContent = "메뉴 열기";
      siteNav.classList.remove("is-open");
    });
  });
}

const year = document.querySelector("#current-year");
if (year) year.textContent = String(new Date().getFullYear());

const progress = document.querySelector(".scroll-progress");
const updateProgress = () => {
  if (!progress) return;
  const scrollable = document.documentElement.scrollHeight - window.innerHeight;
  const percentage = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
  progress.style.width = `${percentage}%`;
};
window.addEventListener("scroll", updateProgress, { passive: true });
updateProgress();

const revealItems = document.querySelectorAll(".reveal");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 },
  );
  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

const puzzleBoard = document.querySelector("#puzzle-board");
const pieceTray = document.querySelector("#piece-tray");
const puzzleStatus = document.querySelector("#puzzle-status");
const puzzleReset = document.querySelector("#puzzle-reset");
const puzzlePanel = document.querySelector(".puzzle-panel");
const puzzleComplete = document.querySelector("#puzzle-complete");
const puzzleSize = 3;
const pieceCount = puzzleSize * puzzleSize;
const svgNamespace = "http://www.w3.org/2000/svg";
const horizontalEdges = Array.from({ length: puzzleSize }, () =>
  Array.from({ length: puzzleSize - 1 }, () => (Math.random() < 0.5 ? 1 : -1)),
);
const verticalEdges = Array.from({ length: puzzleSize - 1 }, () =>
  Array.from({ length: puzzleSize }, () => (Math.random() < 0.5 ? 1 : -1)),
);
let placedPieces = Array(pieceCount).fill(0);
let trayOrder = Array.from({ length: pieceCount }, (_, index) => index + 1);
let selectedPiece = null;

const shuffle = (items) => {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const otherIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[otherIndex]] = [shuffled[otherIndex], shuffled[index]];
  }
  return shuffled;
};

const getPieceEdges = (piece) => {
  const row = Math.floor((piece - 1) / puzzleSize);
  const column = (piece - 1) % puzzleSize;
  return {
    top: row > 0 ? -verticalEdges[row - 1][column] : 0,
    right: column < puzzleSize - 1 ? horizontalEdges[row][column] : 0,
    bottom: row < puzzleSize - 1 ? verticalEdges[row][column] : 0,
    left: column > 0 ? -horizontalEdges[row][column - 1] : 0,
  };
};

const edgeCurve = (direction, polarity) => {
  const profiles = {
    top: {
      1: "C42 -5 49 -6 50 -13 C51 -22 69 -22 70 -13 C71 -6 78 -5 78 0",
      "-1": "C42 5 49 6 50 13 C51 22 69 22 70 13 C71 6 78 5 78 0",
    },
    right: {
      1: "C125 42 126 49 133 50 C142 51 142 69 133 70 C126 71 125 78 120 78",
      "-1": "C115 42 114 49 107 50 C98 51 98 69 107 70 C114 71 115 78 120 78",
    },
    bottom: {
      1: "C78 125 71 126 70 133 C69 142 51 142 50 133 C49 126 42 125 42 120",
      "-1": "C78 115 71 114 70 107 C69 98 51 98 50 107 C49 114 42 115 42 120",
    },
    left: {
      1: "C-5 78 -6 71 -13 70 C-22 69 -22 51 -13 50 C-6 49 -5 42 0 42",
      "-1": "C5 78 6 71 13 70 C22 69 22 51 13 50 C6 49 5 42 0 42",
    },
  };
  return polarity === 0 ? null : profiles[direction][String(polarity)];
};

const getPiecePath = (piece) => {
  const edges = getPieceEdges(piece);
  const topCurve = edgeCurve("top", edges.top);
  const rightCurve = edgeCurve("right", edges.right);
  const bottomCurve = edgeCurve("bottom", edges.bottom);
  const leftCurve = edgeCurve("left", edges.left);
  return [
    "M0 0 L42 0",
    topCurve,
    "L120 0 L120 42",
    rightCurve,
    "L120 120 L78 120",
    bottomCurve,
    "L0 120 L0 78",
    leftCurve,
    "L0 0 Z",
  ].filter(Boolean).join(" ");
};

const createPieceArtwork = (piece) => {
  const row = Math.floor((piece - 1) / puzzleSize);
  const column = (piece - 1) % puzzleSize;
  const clipId = `piece-shape-${piece}`;
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.setAttribute("viewBox", "-22 -22 164 164");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");

  const defs = document.createElementNS(svgNamespace, "defs");
  const clipPath = document.createElementNS(svgNamespace, "clipPath");
  clipPath.setAttribute("id", clipId);
  const clipShape = document.createElementNS(svgNamespace, "path");
  clipShape.setAttribute("d", getPiecePath(piece));
  clipPath.append(clipShape);
  defs.append(clipPath);
  svg.append(defs);

  const image = document.createElementNS(svgNamespace, "image");
  image.setAttribute("href", "planner-art.svg");
  image.setAttribute("x", String(-column * 120));
  image.setAttribute("y", String(-row * 120));
  image.setAttribute("width", "360");
  image.setAttribute("height", "360");
  image.setAttribute("preserveAspectRatio", "none");
  image.setAttribute("clip-path", `url(#${clipId})`);
  svg.append(image);

  const outline = document.createElementNS(svgNamespace, "path");
  outline.setAttribute("d", getPiecePath(piece));
  outline.setAttribute("fill", "none");
  outline.setAttribute("stroke", "#fff");
  outline.setAttribute("stroke-width", "2");
  outline.setAttribute("stroke-linejoin", "round");
  svg.append(outline);
  return svg;
};

const updatePuzzleStatus = (message) => {
  if (!puzzleStatus) return;
  if (message) {
    puzzleStatus.textContent = message;
    return;
  }
  const placedCount = placedPieces.filter(Boolean).length;
  puzzleStatus.textContent = `퍼즐 조각 ${placedCount}/${pieceCount}개를 맞췄어요.`;
};

const placePiece = (piece, slotIndex) => {
  if (!Number.isInteger(piece) || piece < 1 || piece > pieceCount) return;
  if (!trayOrder.includes(piece) || placedPieces[slotIndex] !== 0) return;

  if (piece !== slotIndex + 1) {
    updatePuzzleStatus("그림을 보고 조각이 이어질 자리를 찾아보세요!");
    const slot = puzzleBoard?.querySelector(`[data-slot="${slotIndex + 1}"]`);
    slot?.classList.add("is-wrong");
    window.setTimeout(() => slot?.classList.remove("is-wrong"), 450);
    return;
  }

  placedPieces[slotIndex] = piece;
  trayOrder = trayOrder.filter((trayPiece) => trayPiece !== piece);
  selectedPiece = null;
  renderPuzzle();

  if (placedPieces.every((placedPiece, index) => placedPiece === index + 1)) {
    puzzlePanel?.classList.add("is-complete");
    if (puzzleComplete) puzzleComplete.hidden = false;
    updatePuzzleStatus("완성! 흩어진 생각이 하나의 경험이 됐어요 ✨");
  }
};

const selectPiece = (piece) => {
  selectedPiece = selectedPiece === piece ? null : piece;
  pieceTray?.querySelectorAll(".jigsaw-piece").forEach((button) => {
    const isSelected = Number(button.dataset.piece) === selectedPiece;
    button.classList.toggle("is-selected", isSelected);
    button.setAttribute("aria-pressed", String(isSelected));
  });
  updatePuzzleStatus(
    selectedPiece
      ? `${String(selectedPiece).padStart(2, "0")}번 조각을 선택했어요. 맞는 칸을 눌러주세요.`
      : `퍼즐 조각 ${placedPieces.filter(Boolean).length}/${pieceCount}개를 맞췄어요.`,
  );
};

const renderPuzzle = () => {
  if (!puzzleBoard || !pieceTray) return;
  puzzleBoard.replaceChildren();
  pieceTray.replaceChildren();

  placedPieces.forEach((piece, index) => {
    const slot = document.createElement("button");
    slot.className = "puzzle-slot";
    slot.type = "button";
    slot.dataset.slot = String(index + 1);
    slot.style.setProperty("--target-x", `${(index % puzzleSize) * 50}%`);
    slot.style.setProperty("--target-y", `${Math.floor(index / puzzleSize) * 50}%`);
    slot.setAttribute("aria-label", `${index + 1}번 퍼즐 칸${piece ? ", 조각 놓임" : ", 조각 놓기"}`);

    if (piece) {
      const placed = document.createElement("span");
      placed.className = "placed-piece";
      placed.append(createPieceArtwork(piece));
      slot.append(placed);
    } else {
      const hint = document.createElement("span");
      hint.className = "slot-number";
      hint.setAttribute("aria-hidden", "true");
      hint.textContent = String(index + 1).padStart(2, "0");
      slot.append(hint);
    }

    slot.addEventListener("click", () => {
      if (selectedPiece === null) {
        updatePuzzleStatus("먼저 아래에서 퍼즐 조각을 선택해 주세요.");
        return;
      }
      placePiece(selectedPiece, index);
    });
    slot.addEventListener("dragover", (event) => {
      event.preventDefault();
      slot.classList.add("is-drop-target");
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    });
    slot.addEventListener("dragleave", () => slot.classList.remove("is-drop-target"));
    slot.addEventListener("drop", (event) => {
      event.preventDefault();
      slot.classList.remove("is-drop-target");
      const droppedPiece = Number(event.dataTransfer?.getData("text/plain")) || selectedPiece;
      if (droppedPiece !== null) placePiece(droppedPiece, index);
    });
    puzzleBoard.append(slot);
  });

  trayOrder.forEach((piece) => {
    const button = document.createElement("button");
    button.className = "jigsaw-piece";
    button.type = "button";
    button.draggable = true;
    button.dataset.piece = String(piece);
    button.setAttribute("aria-label", `${piece}번 퍼즐 조각 선택 또는 끌기`);
    button.setAttribute("aria-pressed", String(selectedPiece === piece));
    if (selectedPiece === piece) button.classList.add("is-selected");
    button.append(createPieceArtwork(piece));

    const number = document.createElement("span");
    number.className = "piece-number";
    number.setAttribute("aria-hidden", "true");
    number.textContent = String(piece).padStart(2, "0");
    button.append(number);

    button.addEventListener("click", () => selectPiece(piece));
    button.addEventListener("dragstart", (event) => {
      selectedPiece = piece;
      if (event.dataTransfer) {
        event.dataTransfer.setData("text/plain", String(piece));
        event.dataTransfer.effectAllowed = "move";
      }
      button.classList.add("is-dragging");
    });
    button.addEventListener("dragend", () => button.classList.remove("is-dragging"));
    pieceTray.append(button);
  });

  updatePuzzleStatus();
};

const resetPuzzle = () => {
  placedPieces = Array(pieceCount).fill(0);
  trayOrder = shuffle(Array.from({ length: pieceCount }, (_, index) => index + 1));
  selectedPiece = null;
  puzzlePanel?.classList.remove("is-complete");
  if (puzzleComplete) puzzleComplete.hidden = true;
  renderPuzzle();
};

puzzleReset?.addEventListener("click", resetPuzzle);
resetPuzzle();
