// ============================================================
// MODO MARCUS — lógica principal
// ============================================================

const STORE_KEY = "modoMarcusState_v1";

const HABITS_DEF = [
  { id: "agua",    txt: "Tomé 2 litros de agua",            pts: 10 },
  { id: "pasos",   txt: "Caminé 8.000 pasos",                pts: 15 },
  { id: "gym",     txt: "Fui al gimnasio",                   pts: 25 },
  { id: "cardio",  txt: "Jugué al fútbol o hice cardio",      pts: 20 },
  { id: "sueno",   txt: "Dormí 7 horas",                     pts: 15 },
  { id: "proteina",txt: "Comí proteína suficiente",          pts: 15 },
  { id: "gaseosa", txt: "No tomé gaseosa",                   pts: 10 },
  { id: "dieta",   txt: "Cumplí mi alimentación",            pts: 20 },
];

const QUOTES = [
  "No necesito motivación. Necesito constancia.",
  "Cada día cuenta.",
  "El Marcus del futuro depende de las decisiones de hoy.",
  "La disciplina pesa gramos. El arrepentimiento, toneladas.",
  "No se trata de un día perfecto. Se trata de no abandonar.",
  "Hoy entrenás para el Marcus que todavía no conociste.",
  "Constancia > intensidad.",
  "Las excusas convencen a todos menos a tu cuerpo.",
  "Un hábito a la vez. Un día a la vez.",
  "Lo que hacés hoy en silencio, se va a notar después en voz alta.",
];

const COMEBACK_MSGS = [
  "Un mal día no arruina el progreso.",
  "Volvé hoy. No el lunes.",
  "Lo importante es no abandonar.",
];

const MARCUS_MODES = {
  titan:     { label: "Modo Titán",          focus: ["gym","proteina","sueno"] },
  fisico:    { label: "Modo Físico",         focus: ["gym","cardio","dieta"] },
  futbol:    { label: "Modo Fútbol",         focus: ["cardio","pasos","agua"] },
  objetivos: { label: "Modo Objetivos",      focus: ["dieta","gaseosa","proteina","agua"] },
};

const ACHIEVEMENTS_DEF = [
  { id: "streak7",   ico:"🔥", name:"7 días seguidos",     desc:"Una semana sin fallar",        target:7,  metric:"streakBest" },
  { id: "streak30",  ico:"🏆", name:"30 días seguidos",    desc:"Un mes de disciplina pura",     target:30, metric:"streakBest" },
  { id: "month",     ico:"📅", name:"Primer mes completo", desc:"30 días activos en la app",     target:30, metric:"totalDays" },
  { id: "train100",  ico:"💪", name:"100 entrenamientos",  desc:"Cien sesiones registradas",      target:100,metric:"totalTrainings" },
  { id: "steps100k", ico:"👟", name:"100.000 pasos",       desc:"Acumulados en total",            target:100000, metric:"totalSteps" },
  { id: "level5",    ico:"⚡", name:"Nivel 5",              desc:"Alcanzar el nivel 5",            target:5,  metric:"level" },
  { id: "perfectday",ico:"✅", name:"Día perfecto",         desc:"Cumplir los 8 hábitos en un día",target:1,  metric:"perfectDays" },
  { id: "physical10",ico:"📊", name:"10 mediciones",        desc:"Registrar 10 controles físicos", target:10, metric:"physicalLogs" },
];

// ---------- estado por defecto ----------
function defaultState(){
  return {
    name:"Marcus",
    weightStart:78,
    weightGoal:74,
    tmb:2955,
    selectedMode:null,
    today: todayStr(),
    habitsToday: {},
    lastActiveDate: null,
    streak:0,
    streakBest:0,
    totalDays:0,
    perfectDays:0,
    xp:0,
    physical: [],   // {date, weight, waist, photo}
    trainings: [],  // {date, type, min, steps}
    goalPhoto:null,
    unlocked:{},
    notifEnabled:false,
  };
}

let state = loadState();

function todayStr(){
  const d = new Date();
  return d.toISOString().slice(0,10);
}

function loadState(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if(!raw) return null;
    return JSON.parse(raw);
  }catch(e){ return null; }
}

function saveState(){
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

// ============================================================
// ONBOARDING
// ============================================================
function initOnboarding(){
  if(state){
    document.getElementById("onboarding").style.display="none";
    rolloverDayIfNeeded();
    renderAll();
    return;
  }
  document.getElementById("ob-start").addEventListener("click", ()=>{
    const name = document.getElementById("ob-name").value.trim() || "Marcus";
    const w = parseFloat(document.getElementById("ob-weight").value) || 78;
    const g = parseFloat(document.getElementById("ob-goal").value) || 74;
    const waist = parseFloat(document.getElementById("ob-waist").value);

    state = defaultState();
    state.name = name;
    state.weightStart = w;
    state.weightGoal = g;
    state.physical.push({date: todayStr(), weight: w, waist: waist || null, photo:null});
    saveState();

    document.getElementById("onboarding").style.display="none";
    renderAll();
  });
}

// ============================================================
// DAY ROLLOVER — streak logic
// ============================================================
function rolloverDayIfNeeded(){
  const t = todayStr();
  if(state.today === t) return;

  // evaluate yesterday before moving on
  const doneYesterday = countDoneHabits(state.habitsToday);
  const totalYesterday = HABITS_DEF.length;

  if(state.lastActiveDate){
    const diffDays = dateDiffDays(state.lastActiveDate, t);
    if(diffDays === 1 && doneYesterday >= 4){
      // mantuvo racha si cumplió al menos la mitad
      state.streak += 1;
    } else if(diffDays > 1 || doneYesterday < 4){
      state.streak = 0;
    }
  }
  state.streakBest = Math.max(state.streakBest, state.streak);
  if(doneYesterday === totalYesterday && totalYesterday>0){
    state.perfectDays = (state.perfectDays||0) + 1;
  }

  state.today = t;
  state.habitsToday = {};
  state.lastActiveDate = t;
  state.totalDays = (state.totalDays||0) + 1;
  saveState();
}

function dateDiffDays(a,b){
  const d1 = new Date(a+"T00:00:00");
  const d2 = new Date(b+"T00:00:00");
  return Math.round((d2-d1)/86400000);
}

function countDoneHabits(map){
  return Object.values(map).filter(Boolean).length;
}

// ============================================================
// XP / LEVEL
// ============================================================
function xpForLevel(level){ return 100 * level; } // XP necesaria para subir del nivel `level`
function getLevelInfo(xp){
  let level = 1;
  let remaining = xp;
  while(remaining >= xpForLevel(level)){
    remaining -= xpForLevel(level);
    level++;
  }
  return { level, current: remaining, needed: xpForLevel(level) };
}

// ============================================================
// HABITS RENDER
// ============================================================
function renderHabits(){
  const list = document.getElementById("habit-list");
  list.innerHTML = "";
  const mode = state.selectedMode ? MARCUS_MODES[state.selectedMode] : null;

  HABITS_DEF.forEach(h=>{
    const done = !!state.habitsToday[h.id];
    const el = document.createElement("div");
    el.className = "habit" + (done?" done":"");
    const focused = mode && mode.focus.includes(h.id);
    el.innerHTML = `
      <div class="box">
        <svg viewBox="0 0 24 24" fill="none" stroke="#150900" stroke-width="3"><polyline points="4 12 9 18 20 6"/></svg>
      </div>
      <div class="txt">${h.txt}${focused?' <span style="color:var(--orange);font-size:10px;">★</span>':''}</div>
      <div class="pts">+${h.pts}</div>
    `;
    el.addEventListener("click", ()=>toggleHabit(h.id, h.pts));
    list.appendChild(el);
  });

  const doneCount = countDoneHabits(state.habitsToday);
  document.getElementById("habits-done-count").textContent = `${doneCount}/${HABITS_DEF.length}`;
}

function toggleHabit(id, pts){
  const was = !!state.habitsToday[id];
  state.habitsToday[id] = !was;
  state.xp += was ? -pts : pts;
  if(state.xp < 0) state.xp = 0;
  saveState();
  renderHabits();
  renderHero();
  renderXP();
  checkAchievements();
  if(!was) showToast(`+${pts} XP`);
}

// ============================================================
// HERO / RING
// ============================================================
function renderHero(){
  document.getElementById("home-greet").textContent = `Buenas, ${state.name}`;
  document.getElementById("home-weight").textContent = lastWeight().toFixed(1) + " kg";
  document.getElementById("home-goal").textContent = state.weightGoal.toFixed(1) + " kg";
  document.getElementById("home-streak").textContent = state.streak;

  const startW = state.weightStart;
  const goalW = state.weightGoal;
  const curW = lastWeight();
  let pct = 0;
  if(startW !== goalW){
    pct = ((startW - curW) / (startW - goalW)) * 100;
  }
  pct = Math.max(0, Math.min(100, pct));
  const circumference = 314;
  const offset = circumference - (circumference * pct/100);
  document.getElementById("ring-fg").style.strokeDashoffset = offset;
  document.getElementById("ring-pct").textContent = Math.round(pct) + "%";

  document.getElementById("daily-quote").textContent = quoteOfTheDay();

  renderComeback();
}

function lastWeight(){
  if(state.physical.length === 0) return state.weightStart;
  return state.physical[state.physical.length-1].weight;
}

function quoteOfTheDay(){
  const idx = dayOfYear() % QUOTES.length;
  return QUOTES[idx];
}
function dayOfYear(){
  const d = new Date();
  const start = new Date(d.getFullYear(),0,0);
  return Math.floor((d-start)/86400000);
}

function renderComeback(){
  const slot = document.getElementById("comeback-slot");
  const daysSinceActive = state.lastActiveDate ? dateDiffDays(state.lastActiveDate, todayStr()) : 0;
  if(state.streak === 0 && state.totalDays > 1 && countDoneHabits(state.habitsToday)===0){
    const msg = COMEBACK_MSGS[dayOfYear() % COMEBACK_MSGS.length];
    slot.innerHTML = `<div class="comeback"><span class="ico">🌱</span><div class="txt"><b>${msg}</b><span>Marcá un hábito ahora. Eso ya es volver.</span></div></div>`;
  } else {
    slot.innerHTML = "";
  }
}

// ============================================================
// MARCUS MODE SELECTOR
// ============================================================
function renderMarcusGrid(){
  document.querySelectorAll(".marcus-btn").forEach(btn=>{
    btn.classList.toggle("selected", btn.dataset.mode === state.selectedMode);
    btn.onclick = ()=>{
      state.selectedMode = state.selectedMode === btn.dataset.mode ? null : btn.dataset.mode;
      saveState();
      renderMarcusGrid();
      renderHabits();
      if(state.selectedMode){
        showToast(MARCUS_MODES[state.selectedMode].label + " activado");
      }
    };
  });
}

// ============================================================
// XP BAR
// ============================================================
function renderXP(){
  const info = getLevelInfo(state.xp);
  const pct = Math.min(100, (info.current/info.needed)*100);
  ["","2"].forEach(suf=>{
    const lvl = document.getElementById("xp-level-label"+suf);
    const num = document.getElementById("xp-num-label"+suf);
    const fill = document.getElementById("xp-fill"+suf);
    if(lvl) lvl.textContent = `NIVEL ${info.level}`;
    if(num) num.textContent = `${info.current} / ${info.needed} XP`;
    if(fill) fill.style.width = pct + "%";
  });
}

// ============================================================
// ACHIEVEMENTS / PROGRESS SCREEN
// ============================================================
function metricValue(metric){
  switch(metric){
    case "streakBest": return state.streakBest;
    case "totalDays": return state.totalDays;
    case "totalTrainings": return state.trainings.length;
    case "totalSteps": return state.trainings.reduce((a,t)=>a+(t.steps||0),0);
    case "level": return getLevelInfo(state.xp).level;
    case "perfectDays": return state.perfectDays||0;
    case "physicalLogs": return state.physical.length;
    default: return 0;
  }
}

function checkAchievements(){
  ACHIEVEMENTS_DEF.forEach(a=>{
    const val = metricValue(a.metric);
    if(val >= a.target && !state.unlocked[a.id]){
      state.unlocked[a.id] = true;
      showToast(`🏆 Logro desbloqueado: ${a.name}`);
    }
  });
  saveState();
  renderAchievements();
}

function renderAchievements(){
  const grid = document.getElementById("ach-grid");
  if(!grid) return;
  grid.innerHTML = "";
  let unlockedCount = 0;
  ACHIEVEMENTS_DEF.forEach(a=>{
    const val = metricValue(a.metric);
    const unlocked = !!state.unlocked[a.id] || val >= a.target;
    if(unlocked) unlockedCount++;
    const pct = Math.min(100, (val/a.target)*100);
    const el = document.createElement("div");
    el.className = "ach" + (unlocked?" unlocked":"");
    el.innerHTML = `
      <div class="ico">${a.ico}</div>
      <div class="name">${a.name}</div>
      <div class="desc">${a.desc}</div>
      <div class="bar"><i style="width:${pct}%;"></i></div>
    `;
    grid.appendChild(el);
  });
  const achCountEl = document.getElementById("ach-count");
  if(achCountEl) achCountEl.textContent = `${unlockedCount}/${ACHIEVEMENTS_DEF.length}`;

  document.getElementById("st-level").textContent = getLevelInfo(state.xp).level;
  document.getElementById("st-streak").textContent = state.streak;
  document.getElementById("st-bestStreak").textContent = state.streakBest;
  document.getElementById("st-totalDays").textContent = state.totalDays;
}

// ============================================================
// FISICO SCREEN
// ============================================================
function renderFisico(){
  const cur = lastWeight();
  document.getElementById("f-current").textContent = cur.toFixed(1);
  const delta = cur - state.weightStart;
  const deltaEl = document.getElementById("f-delta");
  deltaEl.textContent = (delta>0?"+":"") + delta.toFixed(1) + " kg";
  deltaEl.style.color = delta < 0 ? "var(--green)" : (delta>0 ? "var(--red)" : "var(--text)");

  drawLineChart("weight-chart", state.physical.map(p=>p.weight));
  drawLineChart("waist-chart", state.physical.filter(p=>p.waist).map(p=>p.waist));

  // fotos
  const pg = document.getElementById("photo-grid");
  pg.innerHTML = "";
  const withPhotos = state.physical.filter(p=>p.photo);
  withPhotos.slice().reverse().forEach(p=>{
    const cell = document.createElement("div");
    cell.className = "photo-cell";
    cell.innerHTML = `<img src="${p.photo}"/><div class="date-tag">${formatDate(p.date)}</div>`;
    pg.appendChild(cell);
  });
  const addCell = document.createElement("div");
  addCell.className = "photo-add";
  addCell.textContent = "+";
  addCell.onclick = ()=>document.getElementById("in-photo").click();
  pg.appendChild(addCell);

  // historial
  const log = document.getElementById("physical-log");
  log.innerHTML = "";
  if(state.physical.length===0){
    log.innerHTML = `<div style="color:var(--text-faint);font-size:13px;">Todavía no hay mediciones.</div>`;
  }
  state.physical.slice().reverse().forEach((p,i)=>{
    const idxReal = state.physical.length-1-i;
    const prev = state.physical[idxReal-1];
    const d = prev ? (p.weight - prev.weight) : 0;
    const entry = document.createElement("div");
    entry.className = "log-entry";
    entry.innerHTML = `
      <div><div class="date">${formatDate(p.date)}</div><div class="main">${p.weight.toFixed(1)} kg${p.waist?` · ${p.waist} cm cintura`:""}</div></div>
      ${prev ? `<div class="delta ${d<0?'down':d>0?'up':''}">${d>0?'+':''}${d.toFixed(1)}</div>` : ""}
    `;
    log.appendChild(entry);
  });
}

function drawLineChart(svgId, values){
  const svg = document.getElementById(svgId);
  svg.innerHTML = "";
  if(values.length < 2){
    svg.innerHTML = `<text x="150" y="60" fill="#5a5a57" font-size="11" text-anchor="middle">Necesitás al menos 2 registros</text>`;
    return;
  }
  const w=300,h=120,pad=10;
  const min = Math.min(...values), max = Math.max(...values);
  const range = max-min || 1;
  const stepX = (w-pad*2)/(values.length-1);
  const pts = values.map((v,i)=>{
    const x = pad + i*stepX;
    const y = h - pad - ((v-min)/range)*(h-pad*2);
    return [x,y];
  });
  const pathD = pts.map((p,i)=>(i===0?"M":"L")+p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ");
  const areaD = pathD + ` L${pts[pts.length-1][0].toFixed(1)},${h-pad} L${pts[0][0].toFixed(1)},${h-pad} Z`;

  svg.innerHTML = `
    <defs>
      <linearGradient id="grad-${svgId}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ff5a1f" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#ff5a1f" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="${areaD}" fill="url(#grad-${svgId})" stroke="none"/>
    <path d="${pathD}" fill="none" stroke="#ff5a1f" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
    ${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#0a0a0a" stroke="#ff5a1f" stroke-width="2"/>`).join("")}
  `;
}

function formatDate(s){
  const d = new Date(s+"T00:00:00");
  return d.toLocaleDateString("es-AR",{day:"2-digit",month:"short"});
}

function fileToDataUrl(file, cb){
  const reader = new FileReader();
  reader.onload = ()=>cb(reader.result);
  reader.readAsDataURL(file);
}

// ============================================================
// ENTRENAMIENTO SCREEN
// ============================================================
function renderEntreno(){
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7*86400000);
  const weekTrainings = state.trainings.filter(t=> new Date(t.date+"T00:00:00") >= weekAgo);

  document.getElementById("e-week-count").textContent = weekTrainings.length;
  document.getElementById("e-total").textContent = state.trainings.length;
  document.getElementById("e-week-min").textContent = weekTrainings.reduce((a,t)=>a+(t.min||0),0);
  document.getElementById("e-steps").textContent = formatNum(state.trainings.reduce((a,t)=>a+(t.steps||0),0));

  const log = document.getElementById("training-log");
  log.innerHTML = "";
  if(state.trainings.length===0){
    log.innerHTML = `<div style="color:var(--text-faint);font-size:13px;">Todavía no hay entrenamientos registrados.</div>`;
  }
  state.trainings.slice().reverse().forEach(t=>{
    const entry = document.createElement("div");
    entry.className = "log-entry";
    entry.innerHTML = `
      <div><div class="date">${formatDate(t.date)}</div><div class="main">${t.type}</div><div class="sub">${t.min?t.min+" min":""}${t.steps?` · ${formatNum(t.steps)} pasos`:""}</div></div>
    `;
    log.appendChild(entry);
  });
}

function formatNum(n){ return n.toLocaleString("es-AR"); }

// ============================================================
// OBJETIVO SCREEN
// ============================================================
function renderObjetivo(){
  const wrap = document.getElementById("goal-photo-wrap");
  const img = document.getElementById("goal-photo-img");
  const placeholder = document.getElementById("goal-photo-placeholder");
  if(state.goalPhoto){
    img.src = state.goalPhoto;
    img.style.display = "block";
    placeholder.style.display = "none";
  } else {
    img.style.display = "none";
    placeholder.style.display = "flex";
  }
}

// ============================================================
// SETTINGS
// ============================================================
function renderSettings(){
  document.getElementById("set-name").value = state.name;
  document.getElementById("set-goal").value = state.weightGoal;
  document.getElementById("set-tmb").value = state.tmb;
  document.getElementById("notif-status").textContent = state.notifEnabled ? "Activado" : "Activar";
}

// ============================================================
// NAVIGATION
// ============================================================
function showScreen(name){
  document.querySelectorAll(".screen").forEach(s=>s.classList.remove("active"));
  const map = {
    home:"screen-home", habits:"screen-habits", fisico:"screen-fisico",
    entreno:"screen-entreno", objetivo:"screen-objetivo", settings:"screen-settings"
  };
  document.getElementById(map[name]).classList.add("active");
  document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active", t.dataset.screen===name));
  document.getElementById("tabbar").style.display = (name==="settings") ? "none" : "flex";

  if(name==="habits") renderAchievements();
  if(name==="fisico") renderFisico();
  if(name==="entreno") renderEntreno();
  if(name==="objetivo") renderObjetivo();
  if(name==="settings") renderSettings();
  window.scrollTo(0,0);
}

// ============================================================
// TOAST
// ============================================================
let toastTimer=null;
function showToast(msg){
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>t.classList.remove("show"), 2200);
}

// ============================================================
// EXPORT / RESET
// ============================================================
function exportData(){
  const blob = new Blob([JSON.stringify(state,null,2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `modo-marcus-${todayStr()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast("Datos exportados");
}

// ============================================================
// NOTIFICATIONS
// ============================================================
async function toggleNotifications(){
  if(!("Notification" in window)){
    showToast("Tu navegador no soporta notificaciones");
    return;
  }
  if(state.notifEnabled){
    state.notifEnabled = false;
    saveState();
    renderSettings();
    showToast("Notificaciones desactivadas");
    return;
  }
  const perm = await Notification.requestPermission();
  if(perm === "granted"){
    state.notifEnabled = true;
    saveState();
    renderSettings();
    showToast("Notificaciones activadas");
    scheduleDailyNotification();
  } else {
    showToast("Permiso denegado");
  }
}

function scheduleDailyNotification(){
  // Best-effort: mientras la app esté abierta, recuerda chequear hábitos a la noche.
  if(!state.notifEnabled) return;
  const now = new Date();
  const target = new Date();
  target.setHours(20,0,0,0);
  if(target <= now) target.setDate(target.getDate()+1);
  const ms = target - now;
  setTimeout(()=>{
    if(state.notifEnabled && Notification.permission==="granted"){
      new Notification("Modo Marcus", {
        body: "¿Ya marcaste tus hábitos de hoy? Cada día cuenta.",
        icon: "icons/icon-192.png"
      });
    }
    scheduleDailyNotification();
  }, ms);
}

// ============================================================
// EVENTS
// ============================================================
function bindEvents(){
  document.querySelectorAll(".tab").forEach(tab=>{
    tab.addEventListener("click", ()=>showScreen(tab.dataset.screen));
  });
  document.getElementById("btn-settings").addEventListener("click", ()=>showScreen("settings"));

  document.getElementById("btn-add-physical").addEventListener("click", ()=>{
    const w = parseFloat(document.getElementById("in-weight").value);
    const waist = parseFloat(document.getElementById("in-waist").value);
    const fileInput = document.getElementById("in-photo");
    if(!w){ showToast("Ingresá un peso válido"); return; }

    const entry = { date: todayStr(), weight: w, waist: waist || null, photo: null };

    const commit = ()=>{
      state.physical.push(entry);
      saveState();
      document.getElementById("in-weight").value="";
      document.getElementById("in-waist").value="";
      fileInput.value="";
      renderFisico();
      renderHero();
      checkAchievements();
      showToast("Medición registrada");
    };

    if(fileInput.files && fileInput.files[0]){
      fileToDataUrl(fileInput.files[0], (dataUrl)=>{
        entry.photo = dataUrl;
        commit();
      });
    } else {
      commit();
    }
  });

  document.getElementById("btn-add-training").addEventListener("click", ()=>{
    const type = document.getElementById("in-train-type").value;
    const min = parseInt(document.getElementById("in-train-min").value) || 0;
    const steps = parseInt(document.getElementById("in-train-steps").value) || 0;

    state.trainings.push({ date: todayStr(), type, min, steps });
    saveState();
    document.getElementById("in-train-min").value="";
    document.getElementById("in-train-steps").value="";
    renderEntreno();
    checkAchievements();
    showToast("Entrenamiento registrado");
  });

  document.getElementById("in-goal-photo").addEventListener("change", (e)=>{
    if(e.target.files && e.target.files[0]){
      fileToDataUrl(e.target.files[0], (dataUrl)=>{
        state.goalPhoto = dataUrl;
        saveState();
        renderObjetivo();
        showToast("Foto objetivo guardada");
      });
    }
  });

  document.getElementById("btn-save-settings").addEventListener("click", ()=>{
    state.name = document.getElementById("set-name").value.trim() || "Marcus";
    state.weightGoal = parseFloat(document.getElementById("set-goal").value) || state.weightGoal;
    state.tmb = parseFloat(document.getElementById("set-tmb").value) || state.tmb;
    saveState();
    renderHero();
    showToast("Cambios guardados");
    showScreen("home");
  });

  document.getElementById("row-export").addEventListener("click", exportData);
  document.getElementById("row-notif").addEventListener("click", toggleNotifications);
  document.getElementById("row-reset").addEventListener("click", ()=>{
    if(confirm("¿Seguro que querés borrar todos tus datos? Esta acción no se puede deshacer.")){
      localStorage.removeItem(STORE_KEY);
      location.reload();
    }
  });
}

// ============================================================
// RENDER ALL
// ============================================================
function renderAll(){
  renderHero();
  renderXP();
  renderHabits();
  renderMarcusGrid();
  renderAchievements();
  bindEvents();
  if(state.notifEnabled) scheduleDailyNotification();
}

// ============================================================
// INIT
// ============================================================
window.addEventListener("DOMContentLoaded", ()=>{
  initOnboarding();

  if("serviceWorker" in navigator){
    navigator.serviceWorker.register("sw.js").catch(()=>{});
  }
});
