'use strict';

const STORAGE_KEY = 'pomodoro_dev_v3';
const LEGACY_STORAGE_KEY = 'pomodoro_dev_v2';
const THEME_NAMES = ['github-dark', 'dracula', 'matrix', 'monokai'];
const MODE_NAMES = ['focus', 'short', 'long'];

const timeDisplay = document.getElementById('timeDisplay');
const statusBadge = document.getElementById('statusBadge');
const progressBar = document.querySelector('.progress-bar');
const progressFill = document.getElementById('progressFill');
const favicon = document.getElementById('appFavicon');
const startPauseBtn = document.getElementById('startPauseBtn');
const resetBtn = document.getElementById('resetBtn');
const zenToggle = document.getElementById('zenToggle');
const soundToggle = document.getElementById('soundToggle');
const noiseToggle = document.getElementById('noiseToggle');
const settingsToggle = document.getElementById('settingsToggle');
const settingsPanel = document.getElementById('settingsPanel');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const themeSelect = document.getElementById('themeSelect');
const focusInput = document.getElementById('focusInput');
const shortInput = document.getElementById('shortInput');
const longInput = document.getElementById('longInput');
const focusDuration = document.getElementById('focusDuration');
const shortDuration = document.getElementById('shortDuration');
const longDuration = document.getElementById('longDuration');
const taskForm = document.getElementById('taskForm');
const taskInput = document.getElementById('taskInput');
const taskList = document.getElementById('taskList');
const emptyTasks = document.getElementById('emptyTasks');
const historyList = document.getElementById('historyList');
const emptyHistory = document.getElementById('emptyHistory');
const todaySessionsEl = document.getElementById('todaySessions');
const todayMinutesEl = document.getElementById('todayMinutes');
const totalSessionsEl = document.getElementById('totalSessions');
const streakCountEl = document.getElementById('streakCount');
const weeklyChartEl = document.getElementById('weeklyChart');
const weeklyTotalEl = document.getElementById('weeklyTotal');
const heatmapGrid = document.getElementById('heatmapGrid');
const clearStatsBtn = document.getElementById('clearStatsBtn');
const exportDataBtn = document.getElementById('exportDataBtn');
const importDataBtn = document.getElementById('importDataBtn');
const paletteToggle = document.getElementById('paletteToggle');
const paletteBackdrop = document.getElementById('paletteBackdrop');
const paletteSearch = document.getElementById('paletteSearch');
const paletteResults = document.getElementById('paletteResults');
const importFile = document.getElementById('importFile');
const toastEl = document.getElementById('toast');
let loadDataError = false;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('visible');
  clearTimeout(toastTimeoutId);
  toastTimeoutId = setTimeout(() => toastEl.classList.remove('visible'), 2800);
}

function getTodayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function shiftDate(date, offset) {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + offset);
  return shifted;
}

function createDefaultData() {
  return {
    durations: { focus: 25, short: 5, long: 15 },
    totalSessions: 0,
    daily: {},
    tasks: [],
    activeTaskId: null,
    history: [],
    sound: true,
    theme: 'github-dark'
  };
}

function normalizeData(value) {
  const defaults = createDefaultData();
  const saved = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const durations = saved.durations && typeof saved.durations === 'object' ? saved.durations : {};
  const normalized = {
    ...defaults,
    durations: { ...defaults.durations },
    daily: {},
    tasks: [],
    history: []
  };

  MODE_NAMES.forEach((mode) => {
    const limit = mode === 'focus' ? 120 : 60;
    const amount = Number(durations[mode]);
    normalized.durations[mode] = Number.isFinite(amount)
      ? Math.min(limit, Math.max(1, Math.round(amount)))
      : defaults.durations[mode];
  });

  normalized.totalSessions = Number.isFinite(Number(saved.totalSessions))
    ? Math.max(0, Math.floor(Number(saved.totalSessions)))
    : 0;
  normalized.sound = typeof saved.sound === 'boolean' ? saved.sound : true;
  normalized.theme = THEME_NAMES.includes(saved.theme) ? saved.theme : 'github-dark';

  if (saved.daily && typeof saved.daily === 'object' && !Array.isArray(saved.daily)) {
    Object.entries(saved.daily).forEach(([date, stats]) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !stats || typeof stats !== 'object') return;
      const sessions = Number(stats.sessions);
      const minutes = Number(stats.minutes);
      normalized.daily[date] = {
        sessions: Number.isFinite(sessions) ? Math.max(0, Math.floor(sessions)) : 0,
        minutes: Number.isFinite(minutes) ? Math.max(0, Math.floor(minutes)) : 0
      };
    });
  }

  if (Array.isArray(saved.tasks)) {
    normalized.tasks = saved.tasks
      .filter(task => task && typeof task === 'object' && typeof task.title === 'string')
      .map((task, index) => {
        const pomodoros = Number(task.pomodoros);
        const focusMinutes = Number(task.focusMinutes);
        return {
          id: typeof task.id === 'string' ? task.id : `imported-${index}`,
          title: task.title.trim().slice(0, 120),
          pomodoros: Number.isFinite(pomodoros) ? Math.max(0, Math.floor(pomodoros)) : 0,
          focusMinutes: Number.isFinite(focusMinutes)
            ? Math.max(0, Math.floor(focusMinutes))
            : Math.max(0, Math.floor(pomodoros || 0)) * normalized.durations.focus,
          done: Boolean(task.done)
        };
      })
      .filter(task => task.title.length > 0);
  }

  const validTaskIds = new Set(normalized.tasks.map(task => task.id));
  normalized.activeTaskId = validTaskIds.has(saved.activeTaskId) ? saved.activeTaskId : null;

  if (Array.isArray(saved.history)) {
    normalized.history = saved.history
      .filter(item => item && typeof item === 'object')
      .slice(0, 500)
      .map(item => ({
        task: typeof item.task === 'string' ? item.task.slice(0, 120) : 'Umumiy fokus',
        time: typeof item.time === 'string' ? item.time.slice(0, 5) : '',
        date: /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : getTodayKey(),
        mins: Number.isFinite(Number(item.mins)) ? Math.max(0, Math.floor(Number(item.mins))) : 0
      }));
  }

  return normalized;
}

function loadData() {
  try {
    const current = localStorage.getItem(STORAGE_KEY);
    const legacy = current === null ? localStorage.getItem(LEGACY_STORAGE_KEY) : null;
    const serialized = current ?? legacy;
    if (serialized === null) return createDefaultData();
    const normalized = normalizeData(JSON.parse(serialized));
    if (current === null) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      } catch (error) {
        console.error('Eski Pomodoro ma’lumotlarini migratsiya qilib bo‘lmadi:', error);
      }
    }
    return normalized;
  } catch (error) {
    console.error('Pomodoro ma’lumotlarini yuklab bo‘lmadi:', error);
    loadDataError = true;
    return createDefaultData();
  }
}

let appData = loadData();
let currentMode = 'focus';
let totalSeconds = appData.durations.focus * 60;
let remainingSeconds = totalSeconds;
let endTime = null;
let timerInterval = null;
let breakReminderTimeoutId = null;
let isRunning = false;
let audioContext = null;
let noiseSource = null;
let noiseGain = null;
let toastTimeoutId = null;
let palettePreviousFocus = null;
let paletteActiveIndex = 0;

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appData));
    return true;
  } catch (error) {
    console.error('Pomodoro ma’lumotlarini saqlab bo‘lmadi:', error);
    showToast('Ma’lumotlarni saqlab bo‘lmadi. Brauzer xotirasi to‘lgan bo‘lishi mumkin.');
    return false;
  }
}

function applyTheme(theme, persist = true) {
  const selectedTheme = THEME_NAMES.includes(theme) ? theme : 'github-dark';
  document.body.dataset.theme = selectedTheme;
  themeSelect.value = selectedTheme;
  const themeColor = getComputedStyle(document.body).getPropertyValue('--bg').trim();
  document.querySelector('meta[name="theme-color"]').content = themeColor;
  updateFavicon();
  if (persist) {
    appData.theme = selectedTheme;
    return saveData();
  }
  return true;
}

function getAudioContext() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    showToast('Brauzeringiz Web Audio API’ni qo‘llab-quvvatlamaydi.');
    return null;
  }
  if (!audioContext) audioContext = new AudioContextClass();
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch((error) => {
      console.error('Audio kontekstini faollashtirib bo‘lmadi:', error);
      showToast('Ovoz qurilmasini faollashtirib bo‘lmadi.');
    });
  }
  return audioContext;
}

function playBeep(type = 'finish') {
  if (!appData.sound) return;
  const context = getAudioContext();
  if (!context) return;
  const notes = type === 'finish' ? [523.25, 659.25, 783.99, 1046.5] : [440];

  notes.forEach((frequency, index) => {
    const startAt = context.currentTime + index * 0.14;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, startAt);
    gain.gain.setValueAtTime(type === 'finish' ? 0.13 : 0.07, startAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.34);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + 0.35);
  });
}

function toggleBrownNoise() {
  if (noiseSource) {
    noiseSource.stop();
    noiseSource.disconnect();
    noiseGain.disconnect();
    noiseSource = null;
    noiseGain = null;
    noiseToggle.classList.remove('active');
    noiseToggle.setAttribute('aria-pressed', 'false');
    noiseToggle.setAttribute('aria-label', 'Fon shovqinini yoqish');
    return;
  }

  const context = getAudioContext();
  if (!context) return;
  const sampleRate = context.sampleRate;
  const buffer = context.createBuffer(1, sampleRate * 3, sampleRate);
  const samples = buffer.getChannelData(0);
  let lastValue = 0;

  for (let index = 0; index < samples.length; index += 1) {
    const white = Math.random() * 2 - 1;
    lastValue = (lastValue + 0.02 * white) / 1.02;
    samples[index] = lastValue * 3.5;
  }

  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  source.loop = true;
  filter.type = 'lowpass';
  filter.frequency.value = 650;
  gain.gain.value = 0.045;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  source.start();
  noiseSource = source;
  noiseGain = gain;
  noiseToggle.classList.add('active');
  noiseToggle.setAttribute('aria-pressed', 'true');
  noiseToggle.setAttribute('aria-label', 'Fon shovqinini o‘chirish');
}

function updateFavicon() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  if (!context) return;

  const styles = getComputedStyle(document.body);
  const color = styles.getPropertyValue(currentMode === 'focus' ? '--accent' : '--break').trim();
  const center = 32;
  const radius = 25;
  const progress = totalSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / totalSeconds)) : 0;

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.strokeStyle = styles.getPropertyValue('--border').trim();
  context.lineWidth = 6;
  context.stroke();
  context.beginPath();
  context.arc(center, center, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  context.strokeStyle = color;
  context.lineWidth = 6;
  context.lineCap = 'round';
  context.stroke();
  context.fillStyle = styles.getPropertyValue('--text').trim();
  context.font = 'bold 22px ui-monospace, monospace';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText('P', center, center + 1);
  favicon.href = canvas.toDataURL('image/png');
}

function updateDisplay() {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  const percent = totalSeconds > 0 ? (remainingSeconds / totalSeconds) * 100 : 0;

  timeDisplay.textContent = formatted;
  document.title = `${formatted} · ${currentMode === 'focus' ? 'Focus' : 'Break'} — Pomodoro Dev`;
  progressFill.style.width = `${percent}%`;
  progressBar.setAttribute('aria-valuenow', String(Math.round(100 - percent)));
  updateFavicon();
}

function tickTimer() {
  if (!isRunning || endTime === null) return;
  const updatedRemaining = Math.max(0, Math.round((endTime - Date.now()) / 1000));
  if (updatedRemaining === remainingSeconds && updatedRemaining > 0) return;
  remainingSeconds = updatedRemaining;
  updateDisplay();
  if (remainingSeconds === 0) completeTimer();
}

function updateDurationLabels() {
  focusDuration.textContent = `${appData.durations.focus}m`;
  shortDuration.textContent = `${appData.durations.short}m`;
  longDuration.textContent = `${appData.durations.long}m`;
}

function requestNotifications() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().catch((error) => {
      console.error('Bildirishnoma ruxsatini so‘rab bo‘lmadi:', error);
    });
  }
}

function completeTimer() {
  if (!isRunning) return;
  const completedMode = currentMode;
  clearInterval(timerInterval);
  timerInterval = null;
  isRunning = false;
  endTime = null;
  remainingSeconds = 0;
  updateDisplay();
  startPauseBtn.textContent = 'Start [Space]';
  playBeep('finish');

  if (completedMode === 'focus') {
    const today = getTodayKey();
    if (!appData.daily[today]) appData.daily[today] = { sessions: 0, minutes: 0 };
    const completedMinutes = appData.durations.focus;
    appData.daily[today].sessions += 1;
    appData.daily[today].minutes += completedMinutes;
    appData.totalSessions += 1;

    const activeTask = appData.tasks.find(task => task.id === appData.activeTaskId);
    const taskName = activeTask ? activeTask.title : 'Umumiy fokus';
    if (activeTask) {
      activeTask.pomodoros += 1;
      activeTask.focusMinutes += completedMinutes;
    }

    appData.history.unshift({
      task: taskName,
      time: new Date().toTimeString().slice(0, 5),
      date: today,
      mins: completedMinutes
    });
    appData.history = appData.history.slice(0, 500);
    saveData();
    renderTasks();
    renderStats();

    const nextMode = appData.daily[today].sessions % 4 === 0 ? 'long' : 'short';
    switchMode(nextMode);
    showBreakReminder();
  } else {
    switchMode('focus');
    statusBadge.textContent = 'BREAK OVER! BACK TO CODE';
  }

  if ('Notification' in window && Notification.permission === 'granted') {
    const message = completedMode === 'focus'
      ? 'Fokus sessiyasi tugadi. Biroz dam oling!'
      : 'Tanaffus tugadi. Kodlashga qaytamiz!';
    new Notification('Pomodoro Dev Timer', { body: message });
  }
}

function toggleTimer() {
  requestNotifications();
  if (isRunning) {
    tickTimer();
    if (!isRunning) return;
    clearInterval(timerInterval);
    timerInterval = null;
    isRunning = false;
    endTime = null;
    startPauseBtn.textContent = 'Resume [Space]';
    statusBadge.textContent = 'PAUSED';
    return;
  }

  playBeep('click');
  endTime = Date.now() + remainingSeconds * 1000;
  isRunning = true;
  startPauseBtn.textContent = 'Pause [Space]';
  statusBadge.textContent = currentMode === 'focus' ? 'DEEP FOCUS...' : 'RECHARGING...';
  tickTimer();
  if (isRunning) timerInterval = setInterval(tickTimer, 200);
}

function resetTimer() {
  clearInterval(timerInterval);
  timerInterval = null;
  isRunning = false;
  endTime = null;
  remainingSeconds = totalSeconds;
  startPauseBtn.textContent = 'Start [Space]';
  statusBadge.textContent = currentMode === 'focus' ? 'READY TO CODE' : 'BREAK TIME';
  updateDisplay();
}

function showBreakReminder() {
  const reminder = 'BREAK: LOOK 20FT AWAY FOR 20s';
  clearTimeout(breakReminderTimeoutId);
  statusBadge.textContent = reminder;
  breakReminderTimeoutId = setTimeout(() => {
    if (!isRunning && currentMode !== 'focus' && statusBadge.textContent === reminder) {
      statusBadge.textContent = 'BREAK TIME';
    }
  }, 5000);
}

function toggleZenMode(forceState) {
  const enabled = typeof forceState === 'boolean'
    ? forceState
    : !document.body.classList.contains('zen-mode');
  document.body.classList.toggle('zen-mode', enabled);
  zenToggle.classList.toggle('active', enabled);
  zenToggle.textContent = enabled ? '🗗' : '⛶';
  zenToggle.setAttribute('aria-pressed', String(enabled));
}

function switchMode(mode) {
  if (!MODE_NAMES.includes(mode)) return;
  currentMode = mode;
  totalSeconds = appData.durations[mode] * 60;
  document.body.classList.toggle('break-mode', mode !== 'focus');
  document.querySelectorAll('.mode-btn').forEach((button) => {
    button.classList.toggle('active', button.dataset.mode === mode);
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  });
  resetTimer();
}

function renderTasks() {
  taskList.replaceChildren();
  appData.tasks.forEach((task) => {
    const item = document.createElement('li');
    item.className = `task-item${task.done ? ' done' : ''}${task.id === appData.activeTaskId ? ' selected' : ''}`;

    const selectButton = document.createElement('button');
    selectButton.type = 'button';
    selectButton.className = 'task-select';
    selectButton.textContent = task.title;
    selectButton.title = `Faol vazifa sifatida tanlash: ${task.title}`;
    selectButton.setAttribute('aria-pressed', String(task.id === appData.activeTaskId));
    selectButton.addEventListener('click', () => {
      appData.activeTaskId = task.id === appData.activeTaskId ? null : task.id;
      saveData();
      renderTasks();
    });

    const meta = document.createElement('div');
    meta.className = 'task-meta';
    const count = document.createElement('span');
    count.className = 'pomodoro-count';
    count.textContent = `🍅 ${task.pomodoros}`;
    count.title = `${task.focusMinutes} fokus daqiqasi`;

    const doneButton = document.createElement('button');
    doneButton.type = 'button';
    doneButton.className = 'task-action';
    doneButton.textContent = task.done ? '↶' : '✓';
    doneButton.title = task.done ? 'Bajarilmagan deb belgilash' : 'Vazifani bajarilgan deb belgilash';
    doneButton.setAttribute('aria-label', doneButton.title);
    doneButton.addEventListener('click', () => {
      task.done = !task.done;
      if (task.done && appData.activeTaskId === task.id) appData.activeTaskId = null;
      saveData();
      renderTasks();
    });

    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.className = 'task-action';
    copyButton.textContent = '📋';
    copyButton.title = 'Conventional commit xabarini nusxalash';
    copyButton.setAttribute('aria-label', copyButton.title);
    copyButton.addEventListener('click', () => copyCommit(task));

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'task-action delete';
    deleteButton.textContent = '×';
    deleteButton.title = 'Vazifani o‘chirish';
    deleteButton.setAttribute('aria-label', deleteButton.title);
    deleteButton.addEventListener('click', () => {
      appData.tasks = appData.tasks.filter(candidate => candidate.id !== task.id);
      if (appData.activeTaskId === task.id) appData.activeTaskId = null;
      saveData();
      renderTasks();
    });

    meta.append(count, doneButton, copyButton, deleteButton);
    item.append(selectButton, meta);
    taskList.appendChild(item);
  });
  emptyTasks.hidden = appData.tasks.length > 0;
}

async function copyCommit(task) {
  const cleanTitle = task.title.replace(/[\r\n]+/g, ' ').trim();
  const commitMessage = `feat: ${cleanTitle} [${task.focusMinutes}m focus]`;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(commitMessage);
    } else {
      const temporaryInput = document.createElement('textarea');
      temporaryInput.value = commitMessage;
      temporaryInput.setAttribute('readonly', '');
      temporaryInput.style.position = 'fixed';
      temporaryInput.style.opacity = '0';
      document.body.appendChild(temporaryInput);
      temporaryInput.select();
      const copied = document.execCommand('copy');
      temporaryInput.remove();
      if (!copied) throw new Error('Clipboard copy was rejected');
    }
    showToast('Commit xabari nusxalandi.');
  } catch (error) {
    console.error('Commit xabarini clipboard’ga nusxalab bo‘lmadi:', error);
    showToast('Nusxalash amalga oshmadi. Clipboard ruxsatini tekshiring.');
  }
}

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) return;
  const id = window.crypto && typeof window.crypto.randomUUID === 'function'
    ? window.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  appData.tasks.unshift({ id, title: title.slice(0, 120), pomodoros: 0, focusMinutes: 0, done: false });
  appData.activeTaskId = id;
  taskInput.value = '';
  saveData();
  renderTasks();
});

function renderWeeklyChart() {
  const dayNames = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];
  const lastSevenDays = [];
  let weeklyMinutes = 0;
  for (let offset = -6; offset <= 0; offset += 1) {
    const date = shiftDate(new Date(), offset);
    const key = getTodayKey(date);
    const minutes = appData.daily[key]?.minutes || 0;
    weeklyMinutes += minutes;
    lastSevenDays.push({ key, day: dayNames[date.getDay()], minutes, today: offset === 0 });
  }

  weeklyTotalEl.textContent = `${weeklyMinutes} daq`;
  weeklyChartEl.replaceChildren();
  const maxMinutes = Math.max(60, ...lastSevenDays.map(day => day.minutes));
  lastSevenDays.forEach((day) => {
    const column = document.createElement('div');
    column.className = `chart-col${day.today ? ' today' : ''}`;
    column.title = `${day.key}: ${day.minutes} daq`;
    column.setAttribute('aria-label', `${day.key}: ${day.minutes} daqiqa`);
    const tooltip = document.createElement('span');
    tooltip.className = 'chart-tooltip';
    tooltip.textContent = `${day.minutes}m`;
    const wrap = document.createElement('div');
    wrap.className = 'chart-bar-wrap';
    const bar = document.createElement('div');
    bar.className = 'chart-bar';
    bar.style.height = `${day.minutes ? Math.max(5, (day.minutes / maxMinutes) * 100) : 0}%`;
    wrap.appendChild(bar);
    const label = document.createElement('span');
    label.className = 'chart-day';
    label.textContent = day.day;
    column.append(tooltip, wrap, label);
    weeklyChartEl.appendChild(column);
  });
}

function renderHeatmap() {
  heatmapGrid.replaceChildren();
  const today = new Date();
  const thisWeekStart = shiftDate(today, -today.getDay());
  const firstDay = shiftDate(thisWeekStart, -15 * 7);

  for (let week = 0; week < 16; week += 1) {
    for (let weekday = 0; weekday < 7; weekday += 1) {
      const date = shiftDate(firstDay, week * 7 + weekday);
      const key = getTodayKey(date);
      const minutes = appData.daily[key]?.minutes || 0;
      const cell = document.createElement('span');
      let level = 0;
      if (minutes > 0) level = minutes < 25 ? 1 : minutes < 50 ? 2 : minutes < 100 ? 3 : 4;
      cell.className = `heatmap-cell level-${level}`;
      cell.title = `${key}: ${minutes} daq`;
      cell.setAttribute('aria-label', `${key}: ${minutes} daq`);
      if (date > today) {
        cell.classList.add('future');
        cell.setAttribute('aria-hidden', 'true');
      }
      heatmapGrid.appendChild(cell);
    }
  }
}

function calculateStreak() {
  const today = new Date();
  const todayKey = getTodayKey(today);
  const yesterdayKey = getTodayKey(shiftDate(today, -1));
  let cursor = appData.daily[todayKey]?.sessions > 0 ? today : shiftDate(today, -1);
  if (!appData.daily[getTodayKey(cursor)]?.sessions) return 0;

  let streak = 0;
  while (appData.daily[getTodayKey(cursor)]?.sessions > 0) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return appData.daily[todayKey]?.sessions > 0 || appData.daily[yesterdayKey]?.sessions > 0 ? streak : 0;
}

function renderStats() {
  const today = appData.daily[getTodayKey()] || { sessions: 0, minutes: 0 };
  todaySessionsEl.textContent = String(today.sessions);
  todayMinutesEl.textContent = `${today.minutes} daq`;
  totalSessionsEl.textContent = String(appData.totalSessions);
  streakCountEl.textContent = `🔥 ${calculateStreak()} kun`;

  historyList.replaceChildren();
  appData.history.slice(0, 10).forEach((session) => {
    const item = document.createElement('li');
    const task = document.createElement('span');
    task.className = 'history-task';
    task.textContent = session.task;
    const meta = document.createElement('span');
    meta.className = 'history-meta';
    meta.textContent = `${session.date} ${session.time} · ${session.mins}m`;
    item.append(task, meta);
    historyList.appendChild(item);
  });
  emptyHistory.hidden = appData.history.length > 0;
  renderWeeklyChart();
  renderHeatmap();
}

function exportData() {
  const backup = {
    application: 'pomodoro-dev-timer',
    version: 3,
    exportedAt: new Date().toISOString(),
    data: appData
  };
  const file = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = `pomodoro-dev-backup-${getTodayKey()}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('JSON zaxira fayli yuklab olindi.');
}

function importDataObject(parsed) {
  const payload = parsed && typeof parsed === 'object' ? (parsed.data || parsed) : null;
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Backup faylining formati noto‘g‘ri.');
  }
  if (!('daily' in payload) && !('tasks' in payload) && !('totalSessions' in payload)) {
    throw new Error('Backup faylida taniladigan Pomodoro ma’lumotlari yo‘q.');
  }
  appData = normalizeData(payload);
  const saved = saveData();
  focusInput.value = String(appData.durations.focus);
  shortInput.value = String(appData.durations.short);
  longInput.value = String(appData.durations.long);
  updateDurationLabels();
  applyTheme(appData.theme, false);
  renderTasks();
  renderStats();
  switchMode(currentMode);
  showToast(saved
    ? 'Ma’lumotlar zaxiradan tiklandi.'
    : 'Ma’lumotlar tiklandi, lekin brauzer xotirasiga saqlanmadi.');
}

function cycleTheme() {
  const index = THEME_NAMES.indexOf(appData.theme);
  const nextTheme = THEME_NAMES[(index + 1) % THEME_NAMES.length];
  if (applyTheme(nextTheme)) {
    showToast(`Mavzu: ${themeSelect.selectedOptions[0].textContent}`);
  }
}

function getPaletteActions() {
  return [
    { id: 'timer', label: isRunning ? 'Taymerni pauza qilish' : 'Taymerni boshlash / davom ettirish', detail: 'Space', run: toggleTimer },
    { id: 'reset', label: 'Taymerni qayta boshlash', detail: 'R', run: resetTimer },
    { id: 'zen', label: 'Zen Mode’ni almashtirish', detail: 'F · Esc', run: () => toggleZenMode() },
    { id: 'noise', label: noiseSource ? 'Brown Noise’ni o‘chirish' : 'Brown Noise’ni yoqish', detail: '🌊', run: toggleBrownNoise },
    { id: 'theme', label: 'Keyingi rang mavzusiga o‘tish', detail: 'Theme', run: cycleTheme },
    { id: 'export', label: 'Ma’lumotlarni JSON sifatida eksport qilish', detail: 'Export', run: exportData },
    { id: 'import', label: 'JSON zaxiradan ma’lumotlarni tiklash', detail: 'Import', run: () => importFile.click() }
  ];
}

function renderPalette() {
  const query = paletteSearch.value.trim().toLocaleLowerCase();
  const actions = getPaletteActions().filter(action => action.label.toLocaleLowerCase().includes(query));
  paletteResults.replaceChildren();

  if (actions.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'palette-empty';
    empty.textContent = 'Mos buyruq topilmadi.';
    paletteResults.appendChild(empty);
    paletteActiveIndex = 0;
    return;
  }

  paletteActiveIndex = Math.min(paletteActiveIndex, actions.length - 1);
  actions.forEach((action, index) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'palette-option';
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', String(index === paletteActiveIndex));
    const label = document.createElement('span');
    label.textContent = action.label;
    const detail = document.createElement('small');
    detail.textContent = action.detail;
    option.append(label, detail);
    option.addEventListener('mouseenter', () => {
      paletteActiveIndex = index;
      updatePaletteSelection();
    });
    option.addEventListener('click', () => {
      closePalette();
      action.run();
    });
    paletteResults.appendChild(option);
  });
}

function updatePaletteSelection() {
  const options = paletteResults.querySelectorAll('.palette-option');
  options.forEach((option, index) => {
    option.setAttribute('aria-selected', String(index === paletteActiveIndex));
  });
  options[paletteActiveIndex]?.scrollIntoView({ block: 'nearest' });
}

function openPalette() {
  palettePreviousFocus = document.activeElement;
  paletteBackdrop.hidden = false;
  paletteSearch.value = '';
  paletteActiveIndex = 0;
  renderPalette();
  paletteSearch.focus();
}

function closePalette() {
  if (paletteBackdrop.hidden) return;
  paletteBackdrop.hidden = true;
  if (palettePreviousFocus instanceof HTMLElement) palettePreviousFocus.focus();
}

function runSelectedPaletteAction() {
  const action = getPaletteActions().filter(candidate =>
    candidate.label.toLocaleLowerCase().includes(paletteSearch.value.trim().toLocaleLowerCase())
  )[paletteActiveIndex];
  if (!action) return;
  closePalette();
  action.run();
}

function isEditableTarget(target) {
  return target instanceof HTMLElement
    && (target.isContentEditable || target.matches('input, textarea, select'));
}

function handleKeyboardShortcuts(event) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    paletteBackdrop.hidden ? openPalette() : closePalette();
    return;
  }

  if (!paletteBackdrop.hidden) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closePalette();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const count = paletteResults.querySelectorAll('.palette-option').length;
      if (count) {
        paletteActiveIndex = (paletteActiveIndex + (event.key === 'ArrowDown' ? 1 : -1) + count) % count;
        updatePaletteSelection();
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      runSelectedPaletteAction();
    }
    return;
  }

  if (isEditableTarget(event.target)) return;
  if (event.code === 'Space') {
    event.preventDefault();
    toggleTimer();
  } else if (event.key.toLowerCase() === 'r') {
    resetTimer();
  } else if (event.key.toLowerCase() === 'f') {
    toggleZenMode();
  } else if (event.key === 'Escape' && document.body.classList.contains('zen-mode')) {
    toggleZenMode(false);
  }
}

function initialize() {
  focusInput.value = String(appData.durations.focus);
  shortInput.value = String(appData.durations.short);
  longInput.value = String(appData.durations.long);
  soundToggle.textContent = appData.sound ? '🔊' : '🔇';
  soundToggle.setAttribute('aria-pressed', String(appData.sound));
  soundToggle.setAttribute('aria-label', appData.sound ? 'Ovozli signalni o‘chirish' : 'Ovozli signalni yoqish');
  applyTheme(appData.theme, false);
  updateDurationLabels();
  switchMode('focus');
  renderTasks();
  renderStats();

  startPauseBtn.addEventListener('click', toggleTimer);
  resetBtn.addEventListener('click', resetTimer);
  zenToggle.addEventListener('click', () => toggleZenMode());
  noiseToggle.addEventListener('click', toggleBrownNoise);
  paletteToggle.addEventListener('click', openPalette);

  soundToggle.addEventListener('click', () => {
    appData.sound = !appData.sound;
    soundToggle.textContent = appData.sound ? '🔊' : '🔇';
    soundToggle.setAttribute('aria-pressed', String(appData.sound));
    soundToggle.setAttribute('aria-label', appData.sound ? 'Ovozli signalni o‘chirish' : 'Ovozli signalni yoqish');
    saveData();
    if (appData.sound) playBeep('click');
  });

  settingsToggle.addEventListener('click', () => {
    settingsPanel.hidden = !settingsPanel.hidden;
    settingsToggle.setAttribute('aria-expanded', String(!settingsPanel.hidden));
  });

  document.querySelectorAll('.mode-btn').forEach((button) => {
    button.addEventListener('click', () => switchMode(button.dataset.mode));
  });

  saveSettingsBtn.addEventListener('click', () => {
    appData.durations.focus = Math.min(120, Math.max(1, Math.round(Number(focusInput.value) || 25)));
    appData.durations.short = Math.min(60, Math.max(1, Math.round(Number(shortInput.value) || 5)));
    appData.durations.long = Math.min(60, Math.max(1, Math.round(Number(longInput.value) || 15)));
    focusInput.value = String(appData.durations.focus);
    shortInput.value = String(appData.durations.short);
    longInput.value = String(appData.durations.long);
    updateDurationLabels();
    const saved = saveData();
    settingsPanel.hidden = true;
    settingsToggle.setAttribute('aria-expanded', 'false');
    switchMode(currentMode);
    if (saved) showToast('Taymer sozlamalari saqlandi.');
  });

  themeSelect.addEventListener('change', () => applyTheme(themeSelect.value));

  clearStatsBtn.addEventListener('click', () => {
    if (!window.confirm('Statistika va sessiya tarixini tozalaysizmi?')) return;
    appData.totalSessions = 0;
    appData.daily = {};
    appData.history = [];
    appData.tasks.forEach((task) => {
      task.pomodoros = 0;
      task.focusMinutes = 0;
    });
    const saved = saveData();
    renderTasks();
    renderStats();
    if (saved) showToast('Statistika tozalandi.');
  });

  exportDataBtn.addEventListener('click', exportData);
  importDataBtn.addEventListener('click', () => importFile.click());

  paletteSearch.addEventListener('input', () => {
    paletteActiveIndex = 0;
    renderPalette();
  });
  paletteBackdrop.addEventListener('click', (event) => {
    if (event.target === paletteBackdrop) closePalette();
  });
  importFile.addEventListener('change', async () => {
    const [file] = importFile.files || [];
    if (!file) return;
    try {
      importDataObject(JSON.parse(await file.text()));
    } catch (error) {
      console.error('JSON backup faylini import qilib bo‘lmadi:', error);
      showToast(error instanceof SyntaxError ? 'JSON faylini o‘qib bo‘lmadi.' : error.message);
    } finally {
      importFile.value = '';
    }
  });

  document.addEventListener('keydown', handleKeyboardShortcuts);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tickTimer();
  });

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.error('Service Worker ro‘yxatdan o‘tmadi:', error);
      showToast('Offline rejimni yoqib bo‘lmadi.');
    });
  }

  if (loadDataError) {
    showToast('Saqlangan ma’lumotlarni yuklab bo‘lmadi. JSON zaxirasini import qilishingiz mumkin.');
  }
}

initialize();
