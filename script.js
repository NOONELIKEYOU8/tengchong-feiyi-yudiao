const state = {
  moodScore: 82,
  vitals: {
    temp: 36.6,
    resp: 16,
    hrv: 75
  },
  emotion: "稳定放松",
  risk: "低风险",
  location: "宿舍",
  schedule: "晚自习（19:00-21:00）",
  timeline: [],
  proactiveTimer: null,
  simulateTimer: null,
  emergencyLocked: false,
  nowPlaying: null
};

const scheduleOptions = [
  "高等数学（08:00-09:40）",
  "实验课（10:00-11:40）",
  "专业课程（14:00-15:40）",
  "社团活动（16:20-17:30）",
  "晚自习（19:00-21:00）"
];

const audioLibrary = [
  { id: "a1", name: "宿舍轻白噪", scene: "宿舍", mood: "紧张焦虑", mode: "noise", reason: "屏蔽杂音，帮助快速平复" },
  { id: "a2", name: "图书馆呼吸节律音", scene: "图书馆", mood: "轻度波动", mode: "breathe", reason: "配合 4-6 呼吸节奏缓释压力" },
  { id: "a3", name: "课堂前低频专注音", scene: "教学楼", mood: "轻度波动", mode: "tone", reason: "降低紧绷感，提升专注" },
  { id: "a4", name: "操场自然风声", scene: "操场", mood: "稳定放松", mode: "noise", reason: "轻运动后保持情绪稳定" },
  { id: "a5", name: "夜间平稳助眠音", scene: "宿舍", mood: "高危预警", mode: "breathe", reason: "在高压后辅助降速与放松" }
];

const readingLibrary = [
  { id: "r1", title: "《情绪急救》", type: "电子书", tags: ["紧张焦虑", "高危预警"], reason: "快速识别焦虑触发点并给出应对动作" },
  { id: "r2", title: "《被讨厌的勇气》", type: "有声书", tags: ["轻度波动", "紧张焦虑"], reason: "通过叙事降低自我苛责，缓解压力" },
  { id: "r3", title: "《呼吸的力量》", type: "电子书", tags: ["轻度波动", "稳定放松"], reason: "适合搭配呼吸训练，维持平稳状态" },
  { id: "r4", title: "《夜间安心故事集》", type: "有声书", tags: ["高危预警", "紧张焦虑"], reason: "睡前低刺激内容，减少反复思虑" },
  { id: "r5", title: "《认知觉醒》", type: "电子书", tags: ["稳定放松"], reason: "状态平稳时适合做深度自我成长" }
];

const refs = {
  emotionLabel: document.getElementById("emotionLabel"),
  riskLevel: document.getElementById("riskLevel"),
  tempVal: document.getElementById("tempVal"),
  respVal: document.getElementById("respVal"),
  hrvVal: document.getElementById("hrvVal"),
  moodScoreVal: document.getElementById("moodScoreVal"),
  moodSlider: document.getElementById("moodSlider"),
  chatWindow: document.getElementById("chatWindow"),
  chatForm: document.getElementById("chatForm"),
  chatInput: document.getElementById("chatInput"),
  chatTemplate: document.getElementById("chatTemplate"),
  scheduleSelect: document.getElementById("scheduleSelect"),
  locationSelect: document.getElementById("locationSelect"),
  audioList: document.getElementById("audioList"),
  readingList: document.getElementById("readingList"),
  readingPlan: document.getElementById("readingPlan"),
  trendChart: document.getElementById("trendChart"),
  emergencyHint: document.getElementById("emergencyHint"),
  eventLog: document.getElementById("eventLog"),
  simulateEmergencyBtn: document.getElementById("simulateEmergencyBtn"),
  nowPlaying: document.getElementById("nowPlaying"),
  stopAudioBtn: document.getElementById("stopAudioBtn")
};

const audioEngine = {
  ctx: null,
  node: null,
  gain: null,
  lfo: null
};

function init() {
  initSchedule();
  bindEvents();
  seedTimeline();
  pushChat("ai", "你好，我是你的安心陪伴助手。现在状态看起来不错，我会每隔一段时间主动关心你。");
  pushChat("ai", "如果你感觉焦虑、疲惫或心慌，可以直接告诉我，我会结合生理数据给你建议。", false);
  renderAll();
  startSimulation();
  startProactiveDialog();
}

function initSchedule() {
  scheduleOptions.forEach((item) => {
    const option = document.createElement("option");
    option.value = item;
    option.textContent = item;
    refs.scheduleSelect.appendChild(option);
  });
  refs.scheduleSelect.value = state.schedule;
}

function bindEvents() {
  refs.moodSlider.addEventListener("input", () => {
    state.moodScore = Number(refs.moodSlider.value);
    evaluateEmotion();
    renderAll();
  });

  refs.chatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = refs.chatInput.value.trim();
    if (!text) return;
    refs.chatInput.value = "";
    pushChat("user", text);
    adaptMoodByText(text);
    evaluateEmotion();
    renderAll();
    setTimeout(() => {
      pushChat("ai", buildCoachReply(text));
    }, 550);
  });

  refs.locationSelect.addEventListener("change", () => {
    state.location = refs.locationSelect.value;
    renderAudioRecommendations();
  });

  refs.scheduleSelect.addEventListener("change", () => {
    state.schedule = refs.scheduleSelect.value;
    renderAudioRecommendations();
  });

  refs.simulateEmergencyBtn.addEventListener("click", () => {
    triggerEmergency("手动触发：检测到突发高危状态");
  });

  refs.stopAudioBtn.addEventListener("click", () => {
    stopAudio();
  });
}

function seedTimeline() {
  for (let i = 0; i < 20; i += 1) {
    state.timeline.push({
      mood: Math.max(48, Math.min(95, 80 + jitter(8))),
      resp: Math.max(12, Math.min(24, 16 + jitter(3)))
    });
  }
}

function startSimulation() {
  if (state.simulateTimer) clearInterval(state.simulateTimer);
  state.simulateTimer = setInterval(() => {
    state.vitals.temp = clamp(36.1 + Math.random() * 1.4 + jitter(0.22), 35.8, 39.3);
    state.vitals.resp = clamp(16 + jitter(4) + Math.round((80 - state.moodScore) / 15), 10, 34);
    state.vitals.hrv = Math.round(clamp(76 + jitter(18) - (80 - state.moodScore) / 1.9, 22, 98));

    const drift = jitter(7) + (state.vitals.resp > 24 ? -6 : 2);
    state.moodScore = Math.round(clamp(state.moodScore + drift, 5, 99));
    refs.moodSlider.value = String(state.moodScore);

    state.timeline.push({ mood: state.moodScore, resp: state.vitals.resp });
    if (state.timeline.length > 24) {
      state.timeline.shift();
    }

    evaluateEmotion();
    renderAll();
    evaluateEmergencyFromVitals();
  }, 6000);
}

function startProactiveDialog() {
  if (state.proactiveTimer) clearInterval(state.proactiveTimer);
  state.proactiveTimer = setInterval(() => {
    const prompts = {
      "稳定放松": [
        "你现在状态不错，可以继续保持这个呼吸节奏。",
        "要不要我给你安排 10 分钟轻阅读，帮助稳定情绪？"
      ],
      "轻度波动": [
        "我注意到你有一点紧绷，我们先做 30 秒深呼吸好吗？",
        "如果方便，先喝口水再回来，我会陪你继续调整。"
      ],
      "紧张焦虑": [
        "你正在承受不小压力，我在。先把注意力放在呼吸：吸气 4 秒，呼气 6 秒。",
        "我已为你准备更温和的音频和阅读内容，随时可以开始。"
      ],
      "高危预警": [
        "我检测到你状态波动较大，建议立刻停止当前活动并坐下休息。",
        "我会持续监测并准备应急联动，请保持呼吸均匀。"
      ]
    };

    const pool = prompts[state.emotion] || prompts["轻度波动"];
    const text = pool[Math.floor(Math.random() * pool.length)];
    pushChat("ai", text);
  }, 18000);
}

function adaptMoodByText(text) {
  const dangerWords = /崩溃|心慌|胸闷|呼吸不上来|不想活|绝望|头晕/;
  const stressWords = /焦虑|压力|紧张|烦|睡不着|害怕|担心/;
  const calmWords = /好多了|放松|平静|舒服|稳定|开心/;

  if (dangerWords.test(text)) {
    state.moodScore = Math.max(8, state.moodScore - 30);
    state.vitals.resp = Math.min(34, state.vitals.resp + 6);
    state.vitals.temp = Math.min(39.3, state.vitals.temp + 0.7);
  } else if (stressWords.test(text)) {
    state.moodScore = Math.max(12, state.moodScore - 16);
  } else if (calmWords.test(text)) {
    state.moodScore = Math.min(97, state.moodScore + 12);
  }
}

function buildCoachReply(text) {
  const lowerRisk = state.emotion === "稳定放松" || state.emotion === "轻度波动";

  if (/睡不着|失眠/.test(text)) {
    return "听到了，你现在更需要让神经系统慢下来。我建议先播放夜间节律音 8 分钟，再听《夜间安心故事集》的一章。";
  }

  if (/考试|作业|答辩|面试/.test(text)) {
    return "这是典型的任务前压力。我们把目标拆小：先完成最容易的一步，再回来告诉我进度，我会继续陪你。";
  }

  if (/心慌|胸闷|呼吸/.test(text)) {
    return "收到，你先坐下并把手放在腹部，跟我做 4-6 呼吸 6 轮。如果 2 分钟后仍明显不适，我会升级应急策略。";
  }

  if (lowerRisk) {
    return "你表达得很清楚，这很重要。我建议你现在进行 5 分钟轻放松，我已经同步更新个性化推荐内容。";
  }

  return "我一直在。你的状态有些高压，我建议先停止高负荷活动，按我给你的呼吸节奏走一轮，我们一步一步来。";
}

function evaluateEmotion() {
  const stress =
    Math.max(0, state.vitals.temp - 37.3) * 24 +
    Math.max(0, state.vitals.resp - 20) * 3.6 +
    Math.max(0, 68 - state.vitals.hrv) * 0.58 +
    (100 - state.moodScore) * 0.72;

  if (stress >= 105) {
    state.emotion = "高危预警";
    state.risk = "高风险";
  } else if (stress >= 72) {
    state.emotion = "紧张焦虑";
    state.risk = "中高风险";
  } else if (stress >= 42) {
    state.emotion = "轻度波动";
    state.risk = "中风险";
  } else {
    state.emotion = "稳定放松";
    state.risk = "低风险";
  }
}

function renderAll() {
  refs.emotionLabel.textContent = state.emotion;
  refs.riskLevel.textContent = state.risk;
  refs.tempVal.textContent = state.vitals.temp.toFixed(1);
  refs.respVal.textContent = String(Math.round(state.vitals.resp));
  refs.hrvVal.textContent = String(state.vitals.hrv);
  refs.moodScoreVal.textContent = String(state.moodScore);

  renderAudioRecommendations();
  renderReadingRecommendations();
  renderTrend();
}

function renderAudioRecommendations() {
  refs.audioList.innerHTML = "";
  const recs = audioLibrary
    .filter((item) => item.scene === state.location || item.mood === state.emotion)
    .slice(0, 3);

  recs.forEach((item) => {
    const wrap = document.createElement("div");
    wrap.className = "recommend-item";
    wrap.innerHTML = `
      <p><strong>${item.name}</strong></p>
      <p class="meta">场景：${state.location} · 课表：${state.schedule}</p>
      <p class="meta">原因：${item.reason}</p>
      <div class="actions">
        <button data-audio-id="${item.id}">播放模拟</button>
      </div>
    `;

    wrap.querySelector("button").addEventListener("click", () => {
      playAudio(item);
    });

    refs.audioList.appendChild(wrap);
  });

  if (!recs.length) {
    refs.audioList.innerHTML = "<p class='meta'>当前状态暂无特定推荐，建议播放基础白噪音。</p>";
  }
}

function renderReadingRecommendations() {
  refs.readingList.innerHTML = "";
  const recs = readingLibrary
    .filter((item) => item.tags.includes(state.emotion))
    .slice(0, 3);

  recs.forEach((item) => {
    const wrap = document.createElement("div");
    wrap.className = "recommend-item";
    wrap.innerHTML = `
      <p><strong>${item.title}</strong> · ${item.type}</p>
      <p class="meta">推荐理由：${item.reason}</p>
      <div class="actions">
        <button data-book-id="${item.id}">加入今晚计划</button>
      </div>
    `;

    wrap.querySelector("button").addEventListener("click", () => {
      addReadingPlan(item);
    });

    refs.readingList.appendChild(wrap);
  });

  if (!recs.length) {
    refs.readingList.innerHTML = "<p class='meta'>当前暂无特定推荐，建议从短篇有声书开始。</p>";
  }
}

function addReadingPlan(item) {
  const exists = Array.from(refs.readingPlan.querySelectorAll("li")).some((li) => li.dataset.id === item.id);
  if (exists) return;

  const li = document.createElement("li");
  li.dataset.id = item.id;
  li.textContent = `${item.title}（${item.type}）`;
  refs.readingPlan.appendChild(li);
  pushChat("ai", `已加入今晚计划：${item.title}。建议在 ${suggestReadingTime()} 开始阅读。`);
}

function suggestReadingTime() {
  const hour = new Date().getHours();
  if (hour < 18) return "20:30";
  if (hour < 22) return `${String(hour + 1).padStart(2, "0")}:00`;
  return "现在";
}

function renderTrend() {
  const canvas = refs.trendChart;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(117, 97, 84, 0.25)";
  ctx.lineWidth = 1;
  for (let i = 1; i <= 4; i += 1) {
    const y = (h / 5) * i;
    ctx.beginPath();
    ctx.moveTo(10, y);
    ctx.lineTo(w - 10, y);
    ctx.stroke();
  }

  const pointsMood = state.timeline.map((d, idx) => ({
    x: 16 + (idx * (w - 32)) / Math.max(1, state.timeline.length - 1),
    y: mapRange(d.mood, 0, 100, h - 18, 18)
  }));

  const pointsResp = state.timeline.map((d, idx) => ({
    x: 16 + (idx * (w - 32)) / Math.max(1, state.timeline.length - 1),
    y: mapRange(d.resp, 10, 34, h - 18, 18)
  }));

  drawLine(ctx, pointsMood, "#c85a37", "心情分");
  drawLine(ctx, pointsResp, "#2f8f8b", "呼吸频率");
}

function drawLine(ctx, points, color, label) {
  if (!points.length) return;
  ctx.beginPath();
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = color;
  points.forEach((p, idx) => {
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();

  const last = points[points.length - 1];
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(last.x, last.y, 3.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "13px ZCOOL XiaoWei";
  ctx.fillText(label, Math.max(12, last.x - 56), Math.max(14, last.y - 8));
}

function mapRange(value, inMin, inMax, outMin, outMax) {
  return outMin + ((value - inMin) / (inMax - inMin)) * (outMax - outMin);
}

function playAudio(track) {
  stopAudio();

  if (!audioEngine.ctx) {
    audioEngine.ctx = new (window.AudioContext || window.webkitAudioContext)();
  }

  const ctx = audioEngine.ctx;
  const gain = ctx.createGain();
  gain.connect(ctx.destination);
  gain.gain.value = 0.05;
  audioEngine.gain = gain;

  if (track.mode === "noise") {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < output.length; i += 1) {
      output[i] = (Math.random() * 2 - 1) * 0.35;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;

    source.connect(filter);
    filter.connect(gain);
    source.start();
    audioEngine.node = source;
  }

  if (track.mode === "tone") {
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = 174;
    osc.connect(gain);
    osc.start();
    audioEngine.node = osc;
  }

  if (track.mode === "breathe") {
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.value = 196;
    lfo.frequency.value = 0.1;
    lfoGain.gain.value = 80;

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    osc.connect(gain);

    osc.start();
    lfo.start();

    audioEngine.node = osc;
    audioEngine.lfo = lfo;
  }

  state.nowPlaying = track.name;
  refs.nowPlaying.textContent = `当前播放：${track.name}（模拟）`;
  pushChat("ai", `已为你播放「${track.name}」。建议配合慢呼吸，持续 3-8 分钟。`, false);
}

function stopAudio() {
  if (audioEngine.node) {
    audioEngine.node.stop();
    audioEngine.node.disconnect();
    audioEngine.node = null;
  }

  if (audioEngine.lfo) {
    audioEngine.lfo.stop();
    audioEngine.lfo.disconnect();
    audioEngine.lfo = null;
  }

  if (audioEngine.gain) {
    audioEngine.gain.disconnect();
    audioEngine.gain = null;
  }

  state.nowPlaying = null;
  refs.nowPlaying.textContent = "当前播放：未播放";
}

function evaluateEmergencyFromVitals() {
  const extreme = state.vitals.temp >= 38.8 || state.vitals.resp >= 30 || state.emotion === "高危预警";
  if (extreme) {
    triggerEmergency("自动监测：生命体征出现异常波动");
  }
}

function triggerEmergency(reason) {
  if (state.emergencyLocked) return;
  state.emergencyLocked = true;

  refs.emergencyHint.textContent = "检测到异常，正在通知紧急联系人并准备医疗报警联动。";
  refs.emergencyHint.classList.add("alert");

  logEvent(reason);
  logEvent("系统动作：向紧急联系人发送短信与电话提醒（模拟）");
  pushChat("ai", "我已启动应急保障流程，并通知紧急联系人。请保持坐姿，缓慢呼吸。", false);

  setTimeout(() => {
    logEvent("高危确认：自动拨打 120 医疗急救电话（模拟）");
    pushChat("ai", "当前属于高危状态，系统已执行医疗报警联动。请等待帮助并保持通话畅通。", false);
  }, 4000);

  setTimeout(() => {
    state.emergencyLocked = false;
    refs.emergencyHint.textContent = "已完成本轮应急动作，持续追踪中。";
  }, 9000);
}

function logEvent(message) {
  const li = document.createElement("li");
  const now = new Date().toLocaleTimeString("zh-CN", { hour12: false });
  li.textContent = `${now} - ${message}`;
  refs.eventLog.prepend(li);
}

function pushChat(role, text, autoScroll = true) {
  const node = refs.chatTemplate.content.firstElementChild.cloneNode(true);
  node.classList.toggle("user", role === "user");
  node.querySelector(".bubble").textContent = text;
  refs.chatWindow.appendChild(node);

  if (autoScroll) {
    refs.chatWindow.scrollTop = refs.chatWindow.scrollHeight;
  }
}

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function jitter(scale) {
  return (Math.random() * 2 - 1) * scale;
}

window.addEventListener("beforeunload", () => {
  stopAudio();
  clearInterval(state.simulateTimer);
  clearInterval(state.proactiveTimer);
});

init();
