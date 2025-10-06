// ====== CONFIGURACIÓN ======
const TIME_LIMIT = 15; // segundos por pregunta
const QUESTIONS_PER_DIFFICULTY = { facil: 5, media: 5, dificil: 5 };
const ORDERED_DIFFICULTIES = ["facil", "media", "dificil"];
const AUTO_NEXT_DELAY_MS = 900; // pequeña pausa para que se vea el acierto/fallo

// Mapear datasets (puedes agregar más archivos aquí)
const DATASETS = {
  naruto: "naruto_preguntas.json",
  onepiece: "onepiece_preguntas.json",
  dragonball: "dragonball_preguntas.json",
  hxh: "hxh_preguntas.json",
  bnha: "bnha_preguntas.json",
  vinland: "vinlandsaga_preguntas.json",
  kimetsu: "kimetsu_preguntas.json",
  fmab: "fmab_preguntas.json",
  aot: "aot_preguntas.json",
  sololeveling: "sololeveling_preguntas.json",
  bleach: "bleach_preguntas.json",
  haikyuu: "haikyuu_preguntas.json",
  jujutsu: "jujutsu_preguntas.json"
};

// Etiquetas bonitas para mostrar el anime seleccionado
const ANIME_LABELS = {
  naruto: "Naruto",
  onepiece: "One Piece",
  dragonball: "Dragon Ball",
  hxh: "Hunter x Hunter",
  bnha: "My hero Academia",
  vinland: "Vinland Saga",
  kimetsu: "Kimetsu no Yaiba",
  fmab: "Full Metal Alchemist Brotherhood",
  aot: "Shingeki no Kyuojin",
  sololeveling: "Solo Leveling",
  bleach: "Bleach",
  haikyuu: "Haikyuu",
  jujutsu: "Jujutsu Kaisen"
};

// Mapear cada anime a su pista de música
const MUSIC = {
  naruto: "assets/audio/naruto.mp3",
  hxh: "assets/audio/hxh.mp3",
  onepiece: "assets/audio/onepiece.mp3",
  jujutsu: "assets/audio/jujutsu.mp3",
  bnha: "assets/audio/bnha.mp3",
  vinland: "assets/audio/vinland.mp3",
  kimetsu: "assets/audio/kimetsu.mp3",
  fmab: "assets/audio/fmab.mp3",
  bleach: "assets/audio/bleach.mp3",
  aot: "assets/audio/aot.mp3",
  sololeveling: "assets/audio/sololeveling.mp3",
  haikyuu: "assets/audio/haikyuu.mp3",
  dragonball: "assets/audio/dragonball.mp3"
};

const BACKGROUNDS = {
  naruto: "assets/imagenes/naruto.jpg",
  hxh: "assets/imagenes/hxh.jpg",
  onepiece: "assets/imagenes/onepiece.jpg",
  bnha: "assets/imagenes/bnha.jpg",
  jujutsu: "assets/imagenes/jujutsu.jpg",
  vinland: "assets/imagenes/vinland.jpg",
  kimetsu: "assets/imagenes/kimetsu.jpg",
  fmab: "assets/imagenes/fmab.jpg",
  bleach: "assets/imagenes/bleach.jpg",
  aot: "assets/imagenes/aot.jpg",
  sololeveling: "assets/imagenes/sololeveling.jpg",
  haikyuu: "assets/imagenes/haikyuu.jpg",
  dragonball: "assets/imagenes/dragonball.jpg"
};

// Reproductor global
let bgm = null;
let bgmTargetVolume = 0.5; // volumen objetivo (para fade)
let bgmFadeInterval = null;

// Guarda cuál anime se está usando en esta partida
let currentAnimeKey = "naruto";

// ====== VARIABLES GLOBALES ======
let playerName = "";
let questionsRaw = [];       // crudas desde el JSON
let questionsNormalized = []; // normalizadas a formato interno
let playlist = [];            // 5 facil -> 5 media -> 5 dificil
let currentQuestionIndex = 0;
let score = 0;
let timer = null;
let timeLeft = TIME_LIMIT;
let autoAdvanceTimeout = null;

// ====== REFERENCIAS UI ======
const historyBtn = document.getElementById("history-btn");
const historyContainer = document.getElementById("history-container");
const startHistoryList = document.getElementById("start-history-list");
const closeHistoryBtn = document.getElementById("close-history");
const startScreen = document.getElementById("start-screen");
const startBtn = document.getElementById("start-btn");
const playerNameInput = document.getElementById("player-name");
const datasetSelect = document.getElementById("dataset-select"); // opcional en HTML
const progressEl = document.getElementById("progress");
const diffBadge = document.getElementById("current-difficulty");
const bgmMuteBtn = document.getElementById("bgm-mute");
const bgmVolume = document.getElementById("bgm-volume");
const quizContainer = document.getElementById("quiz-container");
const welcomeElement = document.getElementById("welcome");
const questionElement = document.getElementById("question");
const answersContainer = document.getElementById("answers");
const nextButton = document.getElementById("next-btn"); // opcional (no necesario)
const scoreContainer = document.getElementById("score-container");
const scoreElement = document.getElementById("score");
const scoreHistoryElement = document.getElementById("score-history");
const timeElement = document.getElementById("time");
const bgImageEl = document.getElementById("bg-image");

// Ocultar/inhabilitar "Siguiente" (el avance es automático)
if (nextButton) {
  nextButton.classList.add("hidden");
  nextButton.disabled = true;
}

// ====== INICIO: CLICK Y ENTER ======
startBtn.addEventListener("click", handleStart);
playerNameInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleStart();
});

function handleStart() {
  const name = playerNameInput.value.trim();
  if (!name) {
    alert("Por favor ingresa tu nombre");
    return;
  }
  playerName = name;

  // Dataset elegido o Naruto por defecto
  currentAnimeKey = (datasetSelect && datasetSelect.value) ? datasetSelect.value : "naruto";
  const datasetUrl = DATASETS[currentAnimeKey] || DATASETS.naruto;

  startBGM(currentAnimeKey);
  setBackgroundForAnime(currentAnimeKey);

  // Mostrar juego
  startScreen.classList.add("hidden");
  quizContainer.classList.remove("hidden");

  // 👇 Mostrar anime en el saludo (p. ej. “Bienvenido, Alex — Naruto”)
  const animeName = ANIME_LABELS[currentAnimeKey] || currentAnimeKey;
  welcomeElement.textContent = `¡Bienvenido/a, ${playerName}! — ${animeName}`;

  // Cargar preguntas
  fetchQuestionsFromDataset(datasetUrl);
}

// ====== CARGA Y NORMALIZACIÓN ======
function fetchQuestionsFromDataset(url) {
  fetch(url)
    .then(res => {
      if (!res.ok) throw new Error(`No se pudo leer ${url} (HTTP ${res.status})`);
      return res.json();
    })
    .then(raw => {
      questionsRaw = raw;
      questionsNormalized = normalizeAnimeFormat(raw); // adapta a {question, answers[], dificultad}
      playlist = buildPlaylistByDifficulty(questionsNormalized, QUESTIONS_PER_DIFFICULTY, ORDERED_DIFFICULTIES);

      // Si falta material, avisamos (pero igual arrancamos con lo que haya)
      const faltantes = checkMissingCounts(questionsNormalized, QUESTIONS_PER_DIFFICULTY);
      if (faltantes.length) {
        console.warn("No hay suficientes preguntas en:", faltantes.join(", "));
        alert(
          "Aviso: no hay suficientes preguntas en: " + faltantes.join(", ") +
          ". La partida usará la cantidad disponible."
        );
      }

      startQuiz();
    })
    .catch(err => {
      console.error(err);
      alert("No se pudieron cargar las preguntas. Verifica el archivo JSON y que esté en la misma carpeta.");
    });
}

function normalizeAnimeFormat(raw) {
  if (!Array.isArray(raw)) throw new Error("El JSON no es un array.");

  // valores válidos de dificultad
  const validDiff = new Set(["facil", "media", "dificil"]);

  return raw
    .filter(q =>
      typeof q.pregunta === "string" &&
      Array.isArray(q.opciones) &&
      q.opciones.length >= 2 &&
      Number.isInteger(q.indice_correcto) &&
      q.indice_correcto >= 0 &&
      q.indice_correcto < q.opciones.length &&
      typeof q.dificultad === "string" &&
      validDiff.has(q.dificultad.toLowerCase())
    )
    .map(q => {
      const correctIdx = q.indice_correcto;
      const answers = q.opciones.map((texto, i) => ({
        text: texto,
        correct: i === correctIdx
      }));
      return {
        question: q.pregunta,
        answers: shuffleArray(answers), // mezclar opciones por pregunta
        dificultad: q.dificultad.toLowerCase()
      };
    });
}

function buildPlaylistByDifficulty(all, perDifficulty, order) {
  const grouped = groupByDifficulty(all);
  const finalList = [];

  order.forEach(diff => {
    const pool = grouped[diff] ? shuffleArray(grouped[diff]) : [];
    const needed = perDifficulty[diff] || 0;
    const chunk = pool.slice(0, needed);
    finalList.push(...chunk);
  });

  return finalList;
}

function groupByDifficulty(list) {
  return list.reduce((acc, q) => {
    (acc[q.dificultad] = acc[q.dificultad] || []).push(q);
    return acc;
  }, {});
}

function checkMissingCounts(all, perDifficulty) {
  const grouped = groupByDifficulty(all);
  const faltantes = [];
  Object.keys(perDifficulty).forEach(diff => {
    const have = (grouped[diff] || []).length;
    const need = perDifficulty[diff];
    if (have < need) faltantes.push(`${diff} (tiene ${have}/necesita ${need})`);
  });
  return faltantes;
}

// ====== LÓGICA DEL QUIZ ======
function startQuiz() {
  currentQuestionIndex = 0;
  score = 0;
  scoreContainer.classList.add("hidden");
  showQuestion();
}

function showQuestion() {
  resetState();

  const currentQuestion = playlist[currentQuestionIndex];
  if (!currentQuestion) {
    showScore();
    return;
  }
  // Progreso y dificultad
  setProgress(currentQuestionIndex, playlist.length);
  setDifficultyBadge(currentQuestion.dificultad);
  questionElement.textContent = currentQuestion.question;

  currentQuestion.answers.forEach(answer => {
    const button = document.createElement("button");
    button.textContent = answer.text;
    button.addEventListener("click", () => selectAnswer(button, answer.correct));
    answersContainer.appendChild(button);
  });

  startTimer();
}

function startBGM(animeKey) {
  const src = MUSIC[animeKey];
  if (!src) {
    stopBGM(true);
    return;
  }
  // Si ya hay una pista sonando, haz crossfade
  if (bgm && !bgm.paused) {
    crossfadeTo(src);
  } else {
    // Crear nuevo reproductor
    if (bgm) { try { bgm.pause(); } catch(e){} }
    bgm = new Audio(src);
    bgm.loop = true;
    // Volumen inicial muy bajo para fade in
    const vol = clamp(parseFloat(bgmVolume?.value ?? "0.5"), 0, 1);
    bgmTargetVolume = vol;
    bgm.volume = 0.0;
    // Autoplay requiere gesto del usuario: estamos dentro de click/Enter => OK
    bgm.play().then(() => fadeToVolume(bgmTargetVolume, 400)).catch(() => {});
  }
  updateMuteIcon();
}

function stopBGM(immediate = false) {
  if (!bgm) return;
  if (immediate) {
    try { bgm.pause(); } catch(e) {}
    bgm = null;
    clearInterval(bgmFadeInterval);
    return;
  }
  // Fade out y pausa
  fadeToVolume(0.0, 400, () => {
    try { bgm.pause(); } catch(e){}
    bgm = null;
  });
}

function crossfadeTo(nextSrc) {
  // Crea el siguiente Audio y sube volumen mientras baja el viejo
  const oldBgm = bgm;
  const newBgm = new Audio(nextSrc);
  newBgm.loop = true;
  const vol = clamp(parseFloat(bgmVolume?.value ?? "0.5"), 0, 1);
  bgmTargetVolume = vol;
  newBgm.volume = 0.0;

  newBgm.play().then(() => {
    // Fade in nuevo y fade out viejo
    fade(newBgm, 0.0, bgmTargetVolume, 400);
    fade(oldBgm, oldBgm.volume, 0.0, 400, () => {
      try { oldBgm.pause(); } catch(e){}
    });
    bgm = newBgm;
    updateMuteIcon();
  }).catch(() => {});
}

function fadeToVolume(target, ms, onEnd) {
  if (!bgm) return;
  fade(bgm, bgm.volume, target, ms, onEnd);
}

function fade(audio, from, to, ms, onEnd) {
  clearInterval(bgmFadeInterval);
  const steps = 20;
  const stepTime = Math.max(10, Math.floor(ms / steps));
  let i = 0;
  audio.volume = clamp(from, 0, 1);
  bgmFadeInterval = setInterval(() => {
    i++;
    const t = i / steps;
    const v = from + (to - from) * t;
    audio.volume = clamp(v, 0, 1);
    if (i >= steps) {
      clearInterval(bgmFadeInterval);
      audio.volume = clamp(to, 0, 1);
      if (onEnd) onEnd();
    }
  }, stepTime);
}

function clamp(x, a, b){ return Math.min(Math.max(x, a), b); }

function updateMuteIcon() {
  if (!bgmMuteBtn || !bgm) return;
  const muted = bgm.muted || bgm.volume === 0;
  bgmMuteBtn.textContent = muted ? "🔇" : "🔊";
  bgmMuteBtn.setAttribute("aria-pressed", String(muted));
}

if (bgmMuteBtn) {
  bgmMuteBtn.addEventListener("click", () => {
    if (!bgm) return;
    bgm.muted = !bgm.muted;
    updateMuteIcon();
  });
}

if (bgmVolume) {
  bgmVolume.addEventListener("input", () => {
    const vol = clamp(parseFloat(bgmVolume.value), 0, 1);
    bgmTargetVolume = vol;
    // Si está muteado, desmutea al mover volumen
    if (bgm) {
      if (bgm.muted && vol > 0) bgm.muted = false;
      fadeToVolume(vol, 150);
      updateMuteIcon();
    }
  });
}

document.addEventListener("visibilitychange", () => {
  if (!bgm) return;
  if (document.hidden) {
    try { bgm.pause(); } catch(e){}
  } else {
    bgm.play().catch(()=>{});
  }
});

function resetState() {
  answersContainer.innerHTML = "";
  clearInterval(timer);
  clearTimeout(autoAdvanceTimeout);
  timeLeft = TIME_LIMIT;
  timeElement.textContent = timeLeft;
}

function startTimer() {
  timer = setInterval(() => {
    timeLeft--;
    timeElement.textContent = timeLeft;
    if (timeLeft <= 0) {
      clearInterval(timer);
      // Tiempo agotado: revelar correcta y auto-avanzar
      disableButtonsAndRevealCorrect();
      scheduleAutoNext();
    }
  }, 2500);
}

function selectAnswer(button, correct) {
  clearInterval(timer);
  if (correct) {
    button.classList.add("correct");
    score++;
  } else {
    button.classList.add("incorrect");
  }
  disableButtonsAndRevealCorrect();
  scheduleAutoNext();
}

function disableButtonsAndRevealCorrect() {
  Array.from(answersContainer.children).forEach(btn => {
    btn.disabled = true;
    const isCorrect = playlist[currentQuestionIndex].answers
      .find(a => a.text === btn.textContent)?.correct;
    if (isCorrect) btn.classList.add("correct");
  });
}

function scheduleAutoNext() {
  autoAdvanceTimeout = setTimeout(() => {
    goNextQuestion();
  }, AUTO_NEXT_DELAY_MS);
}

function goNextQuestion() {
  currentQuestionIndex++;
  if (currentQuestionIndex < playlist.length) {
    showQuestion();
  } else {
    showScore();
  }
}

// (Opcional) Si mantienes el botón "Siguiente" en tu HTML:
if (nextButton) {
  nextButton.addEventListener("click", () => goNextQuestion());
}

function showScore() {
  questionElement.textContent = "";
  answersContainer.innerHTML = "";
  if (nextButton) nextButton.classList.add("hidden");
  scoreContainer.classList.remove("hidden");
  scoreElement.textContent =
    `${playerName}, tu puntaje final es: ${score} de ${playlist.length}!`;

  // Guardar historial en localStorage
// Guardar historial en localStorage (sobrescribe si mismo nombre + mismo anime)
  const history = JSON.parse(localStorage.getItem("quizScores") || "[]");

  const entry = {
    name: playerName,
    anime: currentAnimeKey,
    animeLabel: ANIME_LABELS[currentAnimeKey] || currentAnimeKey,
    score,
    total: playlist.length,
    date: new Date().toLocaleString()
  };

  // Buscar si ya existe una entrada con ese nombre + ese anime
  const idx = history.findIndex(
    h => h.name === entry.name && h.anime === entry.anime
  );

  if (idx >= 0) {
    // Sobrescribe
    history[idx] = entry;
  } else {
    // Crea nueva
    history.push(entry);
  }

  localStorage.setItem("quizScores", JSON.stringify(history));

  // Mostrar últimos 10 (con anime)
  scoreHistoryElement.innerHTML = "";
  history.slice(-10).reverse().forEach(item => {
    const li = document.createElement("li");
    const total = item.total ?? playlist.length ?? "?";
    li.textContent = `${item.date} - ${item.name} (${item.animeLabel || item.anime}): ${item.score}/${total} puntos`;
    scoreHistoryElement.appendChild(li);
  });
}

// ====== UTILIDADES ======
function shuffleArray(arr) {
  return arr.slice().sort(() => Math.random() - 0.5);
}
function setProgress(currentIndex, total) {
  if (!progressEl) return;
  progressEl.textContent = `Pregunta ${currentIndex + 1} / ${total}`;
}

function setDifficultyBadge(diff) {
  if (!diffBadge) return;
  const map = {
    facil: { text: "Fácil", className: "facil" },
    media: { text: "Media", className: "media" },
    dificil: { text: "Difícil", className: "dificil" }
  };

  const info = map[diff] || null;
  diffBadge.classList.add("badge");
  diffBadge.classList.remove("hidden", "facil", "media", "dificil");

  if (info) {
    diffBadge.textContent = info.text;
    diffBadge.classList.add(info.className);
  } else {
    diffBadge.textContent = "";
    diffBadge.classList.add("hidden");
  }
}
// ==== HISTORIAL EN PANTALLA INICIAL ====
historyBtn.addEventListener("click", () => {
  showStartHistory();
});

closeHistoryBtn.addEventListener("click", () => {
  historyContainer.classList.add("hidden");
});

function showStartHistory() {
  const history = JSON.parse(localStorage.getItem("quizScores") || "[]");
  startHistoryList.innerHTML = "";

  if (history.length === 0) {
    const li = document.createElement("li");
    li.textContent = "Todavía no hay partidas registradas.";
    startHistoryList.appendChild(li);
  } else {
    history.slice(-10).reverse().forEach(item => {
      const li = document.createElement("li");
      const total = item.total ?? "?";
      li.textContent = `${item.date} - ${item.name} (${item.animeLabel || item.anime}): ${item.score}/${total} puntos`;
      startHistoryList.appendChild(li);
    });
  }

  historyContainer.classList.remove("hidden");
}

function setBackgroundForAnime(animeKey) {
  if (!bgImageEl) return;
  const nextSrc = BACKGROUNDS[animeKey];
  if (!nextSrc) return; // si no hay imagen mapeada, no cambia

  // Preload para evitar parpadeo
  const img = new Image();
  img.onload = () => {
    // fade out
    bgImageEl.style.opacity = "0";
    // cambia el src cuando ya cargó
    requestAnimationFrame(() => {
      setTimeout(() => {
        bgImageEl.src = nextSrc;
        // fade in
        requestAnimationFrame(() => {
          bgImageEl.style.opacity = "0.2"; // vuelve a tu valor
        });
      }, 150);
    });
  };
  img.src = nextSrc;
}
