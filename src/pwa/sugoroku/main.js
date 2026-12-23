// 民謡スゴロク 追体験 — main.js
// 25マス（5×5）の盤面をさいころで進み、各マスで民謡1曲と土地の言葉をボイスナビで聴く。
// 実GPSではない（追体験）。実到着は minyo-radar 本体のGPS到着証明で。

const INLINE_SPOTS = [
  { song: "御田植歌", place: "春日大社", muni: "奈良市", pref: "奈良県", line: "田を植える唄。奈良の SPRING の便り。" },
  { song: "地搗唄", place: "大窪", muni: "海南市下津町", pref: "和歌山県", line: "窪地の土を固める唄。搗手20人が一箇所30分。", goal: true },
  { song: "安来節", place: "安来", muni: "安来市", pref: "島根県", line: "どじょうすくい踊りの唄。安来節全国優勝大会。" },
  { song: "こきりこ節", place: "高岡", muni: "高岡市", pref: "富山県", line: "越中のおばさん方が唄う、富山の民謡。" },
  { song: "串本節", place: "串本町", muni: "東牟婁郡串本町", pref: "和歌山県", line: "紀伊半島のtipの街の唄。" },
  { song: "みかん摘み唄", place: "有田", muni: "有田市", pref: "和歌山県", line: "みかん畑を歩く唄。" },
  { song: "金魚音頭", place: "大和郡山", muni: "大和郡山市", pref: "奈良県", line: "金魚の城下町、郡山の盆踊り。" },
  { song: "茶摘み唄", place: "大和高原（都祁）", muni: "奈良市都祁", pref: "奈良県", line: "茶摘み女の唄。" },
];
let SPOTS = INLINE_SPOTS;

function validateSpots(spots) {
  if (!Array.isArray(spots)) {
    console.error("Sugoroku spot data must be an array.");
    return false;
  }

  const requiredFields = ["song", "place", "muni", "pref", "line"];
  let valid = true;
  spots.forEach((spot, index) => {
    const missingFields = requiredFields.filter((field) => !spot || spot[field] === undefined || spot[field] === null || spot[field] === "");
    if (missingFields.length > 0) {
      console.error(`Sugoroku spot ${index + 1} is missing required field(s): ${missingFields.join(", ")}.`);
      valid = false;
    }
  });
  return valid;
}

async function loadSpots() {
  try {
    const response = await fetch("./source.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const spots = await response.json();
    if (validateSpots(spots)) {
      SPOTS = spots;
      return;
    }
  } catch (error) {
    console.error("Sugoroku spot data fetch failed; using inline data.", error);
  }

  SPOTS = INLINE_SPOTS;
}
const GOAL_INDEX = 24; // 5×5 = 25マス、ゴールは24マス目（0-based）
let pos = 0;
let voiceOn = false;

const boardEl = document.getElementById("board");
const songNameEl = document.getElementById("songName");
const songPlaceEl = document.getElementById("songPlace");
const songLineEl = document.getElementById("songLine");
const rollBtn = document.getElementById("rollBtn");
const voiceBtn = document.getElementById("voiceBtn");
const goalPanel = document.getElementById("goalPanel");

// --- 盤面描画 ---
function renderBoard() {
  boardEl.innerHTML = "";
  for (let i = 0; i < 25; i++) {
    const cell = document.createElement("div");
    cell.className = "cell";
    if (i < pos) cell.classList.add("done");
    if (i === pos) cell.classList.add("now");
    if (i === GOAL_INDEX) cell.classList.add("goal");
    const spot = SPOTS[i % SPOTS.length];
    cell.innerHTML = `<span class="num">${i + 1}</span><span class="face">${faceFor(i, spot)}</span>`;
    boardEl.appendChild(cell);
  }
}
function faceFor(i, spot) {
  if (i === GOAL_INDEX) return "⛩️";
  if (i === 0) return "🏮";
  const faces = ["🎵", "🍊", "🐟", "🍵", "🌊", "🎋", "🏮", "🎶"];
  return faces[i % faces.length];
}

// --- 音声ナビ ---
function speak(text) {
  if (!voiceOn) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "ja-JP";
    u.rate = 0.95;
    const voices = window.speechSynthesis.getVoices();
    const ja = voices.find((v) => v.lang && v.lang.toLowerCase().indexOf("ja") === 0);
    if (ja) u.voice = ja;
    window.speechSynthesis.speak(u);
  } catch (e) { /* 音声不可環境では無音 */ }
}

// --- マス表示 ---
function showSpot(i) {
  const spot = SPOTS[i % SPOTS.length];
  songNameEl.textContent = spot.song;
  songPlaceEl.innerHTML = `${spot.place}・${spot.muni}（${spot.pref}）<span class="tag virtual">追体験</span>`;
  songLineEl.textContent = `「${spot.line}」`;
  speak(`${spot.song}。${spot.place}、${spot.muni}。${spot.line}`);
}

// --- さいころ ---
function roll() {
  if (pos >= GOAL_INDEX) return;
  const dice = 1 + Math.floor(Math.random() * 6);
  const next = Math.min(pos + dice, GOAL_INDEX);
  pos = next;
  renderBoard();
  if (pos >= GOAL_INDEX) {
    goalPanel.style.display = "block";
    document.getElementById("goalLine").textContent =
      `「さいころは ${dice}。大窪の地搗唄の土地に、追体験で到達しました。」`;
    speak(`さいころは${dice}。大窪の地搗唄の土地に、追体験で到達しました。実地で行くには、民謡レーダー本体で。`);
    rollBtn.disabled = true;
  } else {
    showSpot(pos);
  }
}

rollBtn.addEventListener("click", roll);
voiceBtn.addEventListener("click", () => {
  voiceOn = !voiceOn;
  voiceBtn.textContent = voiceOn ? "🔊 音声ON" : "🔇 音声OFF";
  voiceBtn.setAttribute("aria-pressed", String(voiceOn));
  voiceBtn.classList.toggle("voice-on", voiceOn);
  if (voiceOn) speak("音声ナビを開始します。さいころを振って、民謡の土地を旅しましょう。");
});

// 初期描画
loadSpots().then(() => {
  renderBoard();
  showSpot(0);
});


