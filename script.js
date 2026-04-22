const statValues = document.querySelectorAll(".stat-value");
const observer = new IntersectionObserver(
  (entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) {
        return;
      }
      const element = entry.target;
      animateCounter(element, Number(element.dataset.count));
      obs.unobserve(element);
    });
  },
  { threshold: 0.45 }
);

statValues.forEach((item) => observer.observe(item));

function animateCounter(el, target) {
  const duration = 1200;
  const start = performance.now();

  function update(now) {
    const progress = Math.min((now - start) / duration, 1);
    const value = Math.floor(progress * target);
    el.textContent = target >= 1000 ? value.toLocaleString("zh-CN") : String(value);
    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

const promptInput = document.getElementById("prompt");
const materialSelect = document.getElementById("material");
const complexitySlider = document.getElementById("complexity");
const complexityValue = document.getElementById("complexityValue");
const modelForm = document.getElementById("modelForm");
const progressBar = document.getElementById("progressBar");
const statusBadge = document.getElementById("statusBadge");
const modelMeta = document.getElementById("modelMeta");

const canvas = document.getElementById("modelCanvas");
const ctx = canvas.getContext("2d");

let currentModel = createModel("cube", 3);
let rotationY = 0;
let rotationX = 0;
let currentPalette = paletteByMaterial("emerald");

const SHAPES = {
  cube: {
    vertices: [
      [-1, -1, -1],
      [1, -1, -1],
      [1, 1, -1],
      [-1, 1, -1],
      [-1, -1, 1],
      [1, -1, 1],
      [1, 1, 1],
      [-1, 1, 1]
    ],
    edges: [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7]
    ]
  },
  octahedron: {
    vertices: [
      [0, 1.25, 0],
      [1.1, 0, 0],
      [0, 0, 1.1],
      [-1.1, 0, 0],
      [0, 0, -1.1],
      [0, -1.25, 0]
    ],
    edges: [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [5, 1], [5, 2], [5, 3], [5, 4],
      [1, 2], [2, 3], [3, 4], [4, 1]
    ]
  },
  prism: {
    vertices: [
      [-1, -1, -1],
      [1, -1, -1],
      [0, 1, -1],
      [-1, -1, 1],
      [1, -1, 1],
      [0, 1, 1]
    ],
    edges: [
      [0, 1], [1, 2], [2, 0],
      [3, 4], [4, 5], [5, 3],
      [0, 3], [1, 4], [2, 5]
    ]
  }
};

complexitySlider.addEventListener("input", () => {
  complexityValue.textContent = complexitySlider.value;
});

modelForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const prompt = promptInput.value.trim();
  if (!prompt) {
    promptInput.focus();
    statusBadge.textContent = "请先输入描述";
    return;
  }

  const complexity = Number(complexitySlider.value);
  const material = materialSelect.value;
  const modelType = pickShape(prompt);

  statusBadge.textContent = "生成中";
  progressBar.style.width = "0%";

  simulateProgress(3500, () => {
    currentModel = createModel(modelType, complexity);
    currentPalette = paletteByMaterial(material);
    const faceEstimate = estimateFaces(modelType, complexity);
    const keywords = extractKeywords(prompt);
    const code = buildCode(prompt, material, complexity);

    modelMeta.innerHTML = [
      `<p>模型类型：${labelForShape(modelType)}</p>`,
      `<p>面数估计：${faceEstimate.toLocaleString("zh-CN")}</p>`,
      `<p>风格关键词：${keywords}</p>`,
      `<p>模拟编号：${code}</p>`
    ].join("");

    statusBadge.textContent = "模拟完成";
  });
});

function simulateProgress(duration, onComplete) {
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 2);
    progressBar.style.width = `${Math.floor(eased * 100)}%`;
    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      onComplete();
    }
  }
  requestAnimationFrame(step);
}

function createModel(shapeType, complexity) {
  const base = SHAPES[shapeType] || SHAPES.cube;
  const scale = 1 + complexity * 0.08;
  return {
    vertices: base.vertices.map((v) => [v[0] * scale, v[1] * scale, v[2] * scale]),
    edges: base.edges
  };
}

function paletteByMaterial(material) {
  if (material === "white") {
    return { line: "#d2f0ec", glow: "#f4fff7" };
  }
  if (material === "dark") {
    return { line: "#63c4a6", glow: "#144b3d" };
  }
  if (material === "amber") {
    return { line: "#f4c974", glow: "#6b441a" };
  }
  return { line: "#7ce8b7", glow: "#1c5a47" };
}

function pickShape(prompt) {
  if (/佛|观音|菩萨|牌/.test(prompt)) {
    return "octahedron";
  }
  if (/瑞兽|龙|凤|兽|塔|山/.test(prompt)) {
    return "prism";
  }
  return "cube";
}

function labelForShape(shape) {
  if (shape === "octahedron") {
    return "灵韵体（Octahedron）";
  }
  if (shape === "prism") {
    return "山形体（Prism）";
  }
  return "器物体（Cube）";
}

function estimateFaces(shape, complexity) {
  const base = shape === "octahedron" ? 240 : shape === "prism" ? 320 : 280;
  return base * complexity * 4 + 160;
}

function extractKeywords(prompt) {
  const words = prompt
    .replace(/[，。、“”！!,.?？;；:：]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 4);
  return words.length ? words.join(" / ") : "腾冲 / 玉雕 / 非遗";
}

function buildCode(prompt, material, complexity) {
  const source = `${prompt}|${material}|${complexity}`;
  let hash = 0;
  for (let i = 0; i < source.length; i += 1) {
    hash = (hash << 5) - hash + source.charCodeAt(i);
    hash |= 0;
  }
  return `TC-${Math.abs(hash).toString(36).slice(0, 7).toUpperCase()}`;
}

function drawModel() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const gradient = ctx.createRadialGradient(
    canvas.width * 0.35,
    canvas.height * 0.2,
    40,
    canvas.width * 0.5,
    canvas.height * 0.55,
    canvas.width * 0.7
  );
  gradient.addColorStop(0, currentPalette.glow);
  gradient.addColorStop(1, "#081614");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  rotationY += 0.013;
  rotationX += 0.008;

  const projected = currentModel.vertices.map((point) => projectPoint(point, rotationX, rotationY));

  ctx.strokeStyle = currentPalette.line;
  ctx.lineWidth = 2.1;
  ctx.shadowColor = currentPalette.line;
  ctx.shadowBlur = 7;

  currentModel.edges.forEach(([a, b]) => {
    const p1 = projected[a];
    const p2 = projected[b];
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  });

  ctx.shadowBlur = 0;
  requestAnimationFrame(drawModel);
}

function projectPoint([x, y, z], angleX, angleY) {
  const cosY = Math.cos(angleY);
  const sinY = Math.sin(angleY);
  const cosX = Math.cos(angleX);
  const sinX = Math.sin(angleX);

  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;
  const y1 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  const perspective = 360;
  const scale = perspective / (perspective + z2 * 110 + 260);
  const drawScale = 165;

  return {
    x: canvas.width / 2 + x1 * drawScale * scale,
    y: canvas.height / 2 + y1 * drawScale * scale
  };
}

drawModel();
