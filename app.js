/* A la mesa — local-first, dependency-free interface. */
'use strict';
const E = ScoreEngine;
const $ = selector => document.querySelector(selector);
const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = n => new Intl.NumberFormat('es-CL').format(n);
const uid = () => globalThis.crypto?.randomUUID?.() || `g${Date.now()}${Math.random().toString(36).slice(2)}`;
const COLORS = ['#dbe9d1','#f5dfbd','#d6e4f3','#ead9ec','#f2d4cf','#d2e9e3','#e5dfbd','#dddaf1','#f3e6ca','#ceded8','#e8d2de','#dae4bd'];
const KEY = 'alamesa-v2';
let data = { games: [], templates: [], theme: 'light', activeId: null };
let storageError = '', view = 'home', setup = null, gameId = null, editor = null, toastTimer, installPrompt;
let lastSavedRaw = null, storageConflict = false;
const histories = new Map();
const mesaViews = new Set();
try {
  const raw = localStorage.getItem(KEY);
  lastSavedRaw = raw;
  if (raw) {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.games) || parsed.games.length > 30) throw Error('Formato de partidas inválido.');
    data.games = parsed.games.map(E.validateGame);
    data.activeId = data.games.some(g => g.id === parsed.activeId) ? parsed.activeId : null;
    data.keep = ['auto','on','off'].includes(parsed.keep)?parsed.keep:'auto';
    data.pending = Array.isArray(parsed.pending)?parsed.pending.filter(p=>p&&typeof p.g==='string'&&typeof p.id==='string'&&Array.isArray(p.controls)):[];
    data.theme = parsed.theme === 'dark' ? 'dark' : 'light';
    data.templates = (Array.isArray(parsed.templates) ? parsed.templates : []).slice(0,12).filter(t => {
      try { E.newGame('template', 'custom', t.name, [{id:'p1',name:'Uno',color:0},{id:'p2',name:'Dos',color:1}], t.config); return true; } catch { return false; }
    });
  } else data.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
} catch { storageConflict = true; storageError = 'No se pudo recuperar el guardado. Se conserva sin sobrescribir. Exporta cualquier partida nueva antes de cerrar.'; }
function save() {
  try {
    if (storageConflict || localStorage.getItem(KEY) !== lastSavedRaw) {
      storageConflict = true;
      storageError = 'Hay un guardado distinto o dañado. Exporta tus cambios y recarga antes de seguir; no se sobrescribirá.';
    } else {
      const raw = JSON.stringify(data); localStorage.setItem(KEY, raw); lastSavedRaw = raw; storageError = '';
    }
  } catch { storageError = 'No se pudo guardar en este dispositivo. Exporta la partida para conservarla.'; }
  const status = $('#save-status');
  if (status) status.textContent = storageError ? 'Guardado no disponible' : 'Guardado en este dispositivo';
  const warning = $('#storage-warning');
  if (warning) { warning.hidden = !storageError; warning.textContent = storageError; }
}
const game = () => data.games.find(g => g.id === gameId);
function toast(message) {
  clearTimeout(toastTimer);
  if(message==='La mesa está lista.'){ $('#toast').classList.remove('show');return }
  if($('#pad-count')&&message.length<65){$('#pad-count').textContent=message;return}
  const tip = $('#bank-tip');
  if (tip && (message.length <= 50 || game()?.config.tradeMap==='cargo' && message===game().moves?.at(-1))) {
    $('#toast').classList.remove('show');
    const hint = tip.dataset.hint || tip.textContent;
    tip.dataset.hint = hint;
    tip.textContent = message;
    toastTimer = setTimeout(() => { tip.textContent = hint; }, 2500);
    return;
  }
  $('#toast').textContent = message;
  $('#toast').classList.add('show');
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3800);
}
const paths = {
  plus:'<path d="M12 5v14M5 12h14"/>', arrow:'<path d="m9 5 7 7-7 7"/>', back:'<path d="m14 5-7 7 7 7"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>',
  dice:'<rect x="4" y="3" width="16" height="18" rx="4"/><path d="M4 12h16"/><path d="M9 7h.01M15 17h.01M9 17h.01"/>',
  cards:'<rect x="7" y="3" width="12" height="17" rx="3"/><path d="M4 7v12a3 3 0 0 0 3 3m6-15v9m-3-6h6"/>',
  hex:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9Z"/><path d="m8 14 4-6 4 6Zm-2 3h12"/>',
  columns:'<path d="m3 7 9-4 9 4ZM4 21h16M6 10v7m6-7v7m6-7v7M4 18h16"/>',
  flag:'<path d="M5 21V4c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
  sliders:'<path d="M4 6h5m4 0h7M4 12h9m4 0h3M4 18h2m4 0h10"/><circle cx="11" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M9 21v-8h6v8"/>',
  history:'<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6m3-3v6l4 2"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.01"/>',
  moon:'<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>', sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
  check:'<path d="m5 12 4 4L19 6"/>', shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/><path d="m8 12 3 3 5-6"/>',
  undo:'<path d="M4 10h10a6 6 0 0 1 0 12M4 10l5-5M4 10l5 5"/>', redo:'<path d="M20 10H10a6 6 0 0 0 0 12m10-12-5-5m5 5-5 5"/>',
  more:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>', download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>', upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v5h16v-5"/>', trophy:'<path d="M8 3h8v8a4 4 0 0 1-8 0ZM8 5H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 3v5m-4 1h8"/>', edit:'<path d="m4 16 12-12 4 4L8 20H4Zm10-10 4 4"/>'
};
function icon(name, cls = '') { return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.dice}</svg>`; }
function avatar(p,mode) {
  const catan=mode==='catan';
  return `<span class="avatar${catan?' ck-avatar':''}" style="--player-color:${catan?piece(p):COLORS[p.color]}">${esc(p.name.trim().split(/\s+/).slice(0,2).map(s => [...s][0] || '').join('').toUpperCase())}</span>`; }
const button = (action, text, cls = 'secondary', extra = '') => `<button type="button" class="btn ${cls}" data-action="${action}" ${extra}>${text}</button>`;
function nav(mobile = false) {
  const items = [['home','home','Jugar'],['library','history','Mis partidas'],['help','help','Guía']];
  return `<nav class="${mobile ? 'bottom-nav' : 'desktop-nav'}" aria-label="${mobile ? 'Navegación móvil' : 'Navegación principal'}">${items.map(([v,i,t]) => `<button class="nav-btn ${view === v || (v === 'home' && ['setup','game'].includes(view)) ? 'active' : ''}" data-action="nav" data-view="${v}" ${view === v ? 'aria-current="page"' : ''}>${mobile ? icon(i) : ''}${t}</button>`).join('')}</nav>`;
}
function render() {
  document.documentElement.dataset.theme = data.theme;
  syncTimer();
  const quick=view==='game' && game() && E.kind(game())==='rounds' && !game().finished;
  $('#app').classList.toggle('quick-open',Boolean(quick));
  const content = view === 'setup' ? setupHTML() : view === 'game' && game() ? gameHTML() : view === 'library' ? libraryHTML() : view === 'help' ? helpHTML() : homeHTML();
  $('#toast').classList.remove('show');
  $('#app').classList.toggle('table-open', view==='game' && game()?.mode==='catan' && !game().finished && !bankView(game()));
  $('#app').classList.toggle('bank-open', view === 'game' && bankView(game()));
  $('#app').innerHTML = `<header class="header"><div class="header-inner"><button class="brand" data-action="nav" data-view="home" aria-label="A la mesa, inicio"><img src="icon.svg" alt="">A la mesa<span class="sr-only"> · Marcador de juegos</span></button>${nav()}<div class="header-tools"><span class="save-status"><span class="status-dot"></span><span id="save-status">${storageError ? 'Guardado no disponible' : 'Guardado en este dispositivo'}</span></span><button class="icon-btn" data-action="theme" aria-label="Activar modo ${data.theme === 'dark' ? 'claro' : 'oscuro'}">${icon(data.theme === 'dark' ? 'sun' : 'moon')}</button></div></div></header><main class="main" id="main" tabindex="-1"><div id="storage-warning" class="banner-error" role="alert" ${storageError ? '' : 'hidden'}>${esc(storageError)}</div>${content}</main>${nav(true)}`;
}
function go(v) { closeDialog(); view = v; render(); window.scrollTo({ top: 0 }); $('#main').focus({preventScroll:true}); }
function homeHTML() {
  const recent = data.games.find(g => g.id === data.activeId && !g.finished) || data.games.find(g => !g.finished);
  return `<div class="home-top"><div class="intro"><p class="eyebrow">MENOS CUENTAS. MÁS PARTIDAS.</p><h1>¿Qué jugamos hoy?</h1><p>Elige un juego. Reúne a tu mesa. Lleva los puntos.</p></div><span class="badge">${icon('dice')} Tu compañero de mesa</span></div>
  ${recent ? `<section class="panel resume"><div class="resume-icon">${icon(E.MODES[recent.mode].icon)}</div><div><p class="eyebrow">TU PARTIDA SIGUE AQUÍ</p><h2>${esc(recent.name)}</h2><p class="small">${recent.players.length} participantes · ${E.kind(recent) === 'rounds' ? `${recent.rounds.length} rondas guardadas` : 'Puntuación por categorías'}</p></div>${button('open',`Continuar ${icon('arrow')}`,'',`data-id="${recent.id}"`)}</section>` : ''}
  <div class="section-top"><h2>Elige tu juego</h2><span class="muted small">8 modos</span></div><div class="mode-grid">${Object.entries(E.MODES).map(([id,m]) => `<button class="mode-card" data-action="choose-mode" data-mode="${id}"><span class="game-icon">${icon(m.icon)}</span>${icon('arrow','arrow')}<strong>${m.name}</strong><small>${m.description}</small></button>`).join('')}</div>
  ${data.templates.length ? `<div class="section-top" style="margin-top:28px"><h2>Tus juegos personalizados</h2></div><div class="mode-grid">${data.templates.map((t,i) => `<button class="mode-card" data-action="template" data-index="${i}"><span class="game-icon">${icon('sliders')}</span><strong>${esc(t.name)}</strong><small>${t.config.kind === 'sheet' ? `${t.config.categories.length} categorías` : 'Por rondas'} · ${t.config.order === 'high' ? 'Mayor' : 'Menor'} puntaje gana</small></button>`).join('')}</div>` : ''}
  <p class="footnote">${icon('shield')} Sin cuentas. Tus partidas se guardan en este dispositivo.</p>`;
}
function startSetup(mode, template) {
  const last = data.games.find(g => g.id === data.activeId);
  const minimum = ['catan','seven'].includes(mode) ? 3 : 2;
  const max = mode === 'catan' ? 6 : mode === 'seven' ? 7 : mode === 'uno' ? 10 : 12;
  const players = last ? E.clone(last.players).slice(0,max) : [];
  while (players.length < minimum) players.push({ id: uid(), name: `Jugador ${players.length+1}`, color: players.length });
  setup = { mode, name: template?.name || E.MODES[mode].name, players, config: template ? E.clone(template.config) : E.defaultConfig(mode), saveTemplate: !!template };
  if(mode==='catan') initCatanSetup(setup,data.games.find(g=>g.mode==='catan'),template);
  go('setup');
}
function numberField(id, label, value, note = '', min = 0, max = 999999) { return `<div class="field"><label for="${id}">${label}</label><input id="${id}" name="${id}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" value="${value}" required>${note ? `<small>${note}</small>` : ''}</div>`; }
function cariocaSetupHTML() {
  const c = setup.config, plan = c.cariocaRounds;
  return `<div class="field"><label for="carioca-variant">Rondas de Carioca</label><select id="carioca-variant" name="carioca-variant">
    ${!plan ? '<option value="legacy" selected>Sin objetivos · conservar reglas anteriores</option>' : ''}
    <option value="ten" ${plan && c.cariocaVariant === 'ten' ? 'selected' : ''}>10 rondas · incluye Escala sucia y Escala real</option>
    <option value="seven" ${c.cariocaVariant === 'seven' ? 'selected' : ''}>7 rondas · partida corta</option>
    <option value="custom" ${c.cariocaVariant === 'custom' ? 'selected' : ''}>Secuencia personalizada</option>
  </select><small>La variante de 10 rondas es la elegida para esta mesa. Puedes adaptar las combinaciones antes de empezar.</small></div>
  ${plan ? `<p class="note">Gana el menor puntaje al completar las ${plan.length} rondas. Los puntajes se ingresan manualmente.</p><details class="carioca-setup" ${c.cariocaVariant === 'custom' ? 'open' : ''}><summary>Ver y personalizar las ${plan.length} rondas</summary><p class="hint">Edita los nombres y las descripciones o cambia el orden. Los cambios crean una secuencia personalizada.</p><div class="carioca-objectives">${plan.map((r,i) => `<section class="carioca-objective"><div class="section-top"><h3>Ronda ${i+1}</h3><div class="toolbar"><button class="icon-btn" type="button" data-action="move-objective" data-index="${i}" data-direction="-1" aria-label="Subir ronda ${i+1}" ${i===0?'disabled':''}>↑</button><button class="icon-btn" type="button" data-action="move-objective" data-index="${i}" data-direction="1" aria-label="Bajar ronda ${i+1}" ${i===plan.length-1?'disabled':''}>↓</button><button class="icon-btn danger" type="button" data-action="remove-objective" data-id="${r.id}" aria-label="Eliminar ronda ${i+1}">${icon('close')}</button></div></div><div class="field"><label for="objective-name-${r.id}">Combinación requerida</label><input id="objective-name-${r.id}" name="objective-name-${r.id}" value="${esc(r.name)}" maxlength="80" required></div><div class="field"><label for="objective-description-${r.id}">Cómo completarla</label><textarea id="objective-description-${r.id}" name="objective-description-${r.id}" rows="3" maxlength="400" required>${esc(r.description)}</textarea></div></section>`).join('')}</div>${button('add-objective',`${icon('plus')} Agregar ronda`,'secondary wide')}</details>` : '<p class="note">Esta configuración no tiene objetivos. Puedes continuar así o elegir una secuencia para la nueva partida.</p>'}`;
}
function cariocaPlanHTML(g) {
  if (g.mode !== 'cumulative') return '';
  const progress = E.cariocaProgress(g);
  if (!progress) return '<p class="note carioca-notice">Partida anterior sin objetivos definidos. Conserva sus reglas y puntajes originales.</p>';
  const done = new Set(g.rounds.map(r => r.objectiveId));
  return `<details class="panel carioca-plan"><summary>Rondas de esta partida · ${progress.completed}/${progress.total} guardadas</summary><ol>${g.config.cariocaRounds.map((r,i) => `<li ${progress.objective?.id === r.id ? 'class="current" aria-current="step"' : ''}><div><strong>${i+1}. ${esc(r.name)}</strong><span class="badge ${progress.objective?.id === r.id ? 'green' : ''}">${done.has(r.id) ? 'Guardada' : progress.objective?.id === r.id ? 'Actual' : 'Pendiente'}</span></div><p>${esc(r.description)}</p></li>`).join('')}</ol></details>`;
}
function roundDescription(g, round = null) {
  const objective = round ? g.config.cariocaRounds?.find(r => r.id === round.objectiveId) : E.cariocaProgress(g)?.objective;
  return objective ? `<p class="note round-objective">${esc(objective.description)}</p>` : '';
}
function setupHTML() {
  const s = setup, c = s.config, m = E.MODES[s.mode];
  if (s.mode==='catan') return catanSetupHTML(s);
  const custom = s.mode === 'custom';
  const rounds = custom ? c.kind === 'rounds' : m.kind === 'rounds';
  const guided = s.mode === 'cumulative' && Array.isArray(c.cariocaRounds);
  return `${button('nav',`${icon('back')} Cambiar juego`,'ghost back','data-view="home"')}<div class="page-heading"><div><p class="eyebrow">PREPARA LA MESA</p><h1 style="margin-top:7px">${m.name}</h1></div><span class="game-icon">${icon(m.icon)}</span></div>
  <form id="setup-form"><div class="setup-layout"><section class="panel"><div class="section-top"><h2>¿Quiénes juegan?</h2><span class="badge">${s.players.length} participantes</span></div>${s.mode==='domino'?button('teams','Jugar por parejas','secondary wide'):''}${playerPicker()}<div class="players">${s.players.map((p,i) => `<div class="player-edit">${avatar(p)}<label class="sr-only" for="name-${p.id}">Nombre del participante ${i+1}</label><input id="name-${p.id}" name="name-${p.id}" value="${esc(p.name)}" maxlength="28" autocomplete="off" required><button class="icon-btn" data-action="remove-player" data-id="${p.id}" type="button" aria-label="Quitar participante ${i+1}">${icon('close')}</button></div>`).join('')}</div>${button('add-player',`${icon('plus')} Agregar participante`,'secondary wide','style="margin-top:16px"')}<p class="hint" style="margin-top:14px">${s.mode === 'seven' ? 'De 3 a 7 jugadores. No corresponde a 7 Wonders Duel.' : s.mode === 'catan' ? 'De 3 a 4 jugadores; para 5 o 6 necesitas la ampliación.' : s.mode === 'uno' ? 'De 2 a 10 jugadores.' : 'De 2 a 12 participantes. También puedes usar nombres de equipos.'}</p></section>
  <section class="panel stack"><h2>Reglas de la partida</h2><div class="field"><label for="game-name">Nombre de la partida</label><input id="game-name" name="game-name" maxlength="60" value="${esc(s.name)}" required></div>
  ${custom ? `<div class="field"><label for="custom-kind">Cómo anotar</label><select id="custom-kind" name="custom-kind"><option value="rounds" ${c.kind === 'rounds' ? 'selected' : ''}>Por rondas</option><option value="sheet" ${c.kind === 'sheet' ? 'selected' : ''}>Por categorías</option></select></div>` : ''}
  ${guided ? '' : ['free','domino','custom','cumulative'].includes(s.mode) ? `<div class="field"><label for="order">Quién gana</label><select id="order" name="order"><option value="high" ${c.order === 'high' ? 'selected' : ''}>Mayor puntaje</option><option value="low" ${c.order === 'low' ? 'selected' : ''}>Menor puntaje</option></select></div>` : `<p class="note">${s.mode === 'seven' ? 'Gana el mayor puntaje; las monedas desempatan. La ciencia y la tesorería se calculan automáticamente.' : s.mode === 'uno' ? 'Quien gana la mano recibe los puntos de las cartas que les quedan a los demás. La meta clásica es 500.' : 'Gana el mayor puntaje. Configura la meta de tu mesa.'}</p>`}
  ${s.mode !== 'seven' && !guided ? numberField('target',s.mode === 'catan' ? 'Meta de victoria' : 'Meta de puntos',c.target, ['limit','uno','catan'].includes(s.mode) ? 'Puntos necesarios para terminar.' : '0 = sin meta. Con meta, se cierra cuando alguien la alcanza.', ['limit','uno','catan'].includes(s.mode) ? 1 : 0) : ''}
  ${rounds && !guided ? numberField('round-limit','Cantidad de rondas',c.roundLimit,'0 = sin límite de rondas.',0,500) : ''}
  ${s.mode === 'cumulative' ? cariocaSetupHTML() : ''}
  ${s.mode === 'domino' ? '<p class="hint">Marcador flexible: anota los puntos de cada mano según la variante acordada. No decide cierres ni cuenta fichas automáticamente.</p>' : ''}
  ${custom && c.kind === 'sheet' ? `<div><div class="section-top"><h3>Categorías</h3><span class="small muted">Puntos × valor</span></div><div class="categories">${c.categories.map(cat => `<div class="category-edit"><input name="cat-name-${cat.id}" aria-label="Nombre de categoría" value="${esc(cat.name)}" maxlength="32" required><input name="cat-factor-${cat.id}" aria-label="Valor por unidad de ${esc(cat.name)}" type="number" min="-100" max="100" step="1" value="${cat.factor}" required><button class="icon-btn" type="button" data-action="remove-category" data-id="${cat.id}" aria-label="Quitar ${esc(cat.name)}">${icon('close')}</button></div>`).join('')}</div>${button('add-category',`${icon('plus')} Agregar categoría`,'secondary wide','style="margin-top:12px"')}<p class="hint" style="margin-top:8px">Ejemplo: gemas × 3, penalizaciones × −1. Hasta 16 categorías.</p></div>` : ''}
  ${custom ? `<label class="check"><input name="save-template" type="checkbox" ${s.saveTemplate?'checked':''}><span>Guardar estas reglas en «Tus juegos»</span></label>` : ''}</section></div>
  <p id="setup-error" class="error" role="alert"></p><div class="setup-action"><p>Todo listo para una buena partida.</p><button class="btn" type="submit">Comenzar partida ${icon('arrow')}</button></div></form>`;
}
function readSetup() {
  const f = new FormData($('#setup-form')), c = setup.config;
  setup.name = String(f.get('game-name') || '').trim();
  setup.players.forEach(p => p.name = String(f.get(`name-${p.id}`) || '').trim());
  if (f.has('order')) c.order = f.get('order');
  if (f.has('target')) c.target = setup.mode==='catan'&&!f.get('target')?0:E.integer(f.get('target'),0);
  if (f.has('round-limit')) c.roundLimit = E.integer(f.get('round-limit'),0,500);
  if (setup.mode === 'cumulative' && c.cariocaRounds) {
    c.cariocaRounds.forEach(r => {
      const name = f.get(`objective-name-${r.id}`), description = f.get(`objective-description-${r.id}`);
      if (name !== null && description !== null) {
        if (name.trim() !== r.name || description.trim() !== r.description) c.cariocaVariant = 'custom';
        r.name = name.trim(); r.description = description.trim();
      }
    });
    c.roundLimit = c.cariocaRounds.length; c.target = 0; c.order = 'low';
  }
  c.categories.forEach(cat => { cat.name = String(f.get(`cat-name-${cat.id}`) || cat.name).trim(); if (f.has(`cat-factor-${cat.id}`)) cat.factor = E.integer(f.get(`cat-factor-${cat.id}`),-100,100); });
  if (f.has('custom-kind')) c.kind = f.get('custom-kind');
  for (const k of ['citiesKnights','seafarers','harbor','other']) if (setup.mode === 'catan') c[k] = f.has(k);
  if (setup.mode==='catan') catanSetupFields(setup,f);
  setup.saveTemplate = f.has('save-template');
}
function rankHTML(g, editable = true) {
  return E.ranking(g).map(p => `<${editable && E.kind(g) === 'sheet' && !g.finished ? 'button' : 'div'} class="rank-row ${p.rank === 1 ? 'leader' : ''}" ${editable && E.kind(g) === 'sheet' && !g.finished ? `type="button" data-action="edit-player" data-id="${p.id}" aria-label="Editar puntos de ${esc(p.name)}"` : ''}><span class="rank">${p.rank === 1 ? icon('trophy') : p.rank}</span>${avatar(p,g.mode)}<span class="rank-main"><strong>${esc(p.name)}</strong><small>${g.mode==='catan'&&g.finished&&g.winnerId===p.id?'Ganó en su turno':g.mode === 'seven' ? `${fmt(p.coins)} monedas · desempate` : E.kind(g) === 'sheet' && !g.finished ? 'Toca para anotar' : p.rank === 1 && E.ranking(g).filter(x=>x.rank===1).length>1 ? 'Empate en el primer lugar' : `Posición ${p.rank}`}</small></span><span class="points">${fmt(p.total)}<small>puntos</small></span>${E.kind(g)==='sheet' && !g.finished ? icon('arrow') : ''}</${editable && E.kind(g) === 'sheet' && !g.finished ? 'button' : 'div'}>`).join('');
}
function atEnd(g) { const progress = E.cariocaProgress(g); return progress ? !progress.objective : E.reached(g) || (g.config.roundLimit > 0 && g.rounds.length >= g.config.roundLimit); }
function bankView(g) {
  return g?.mode === 'catan' && !g.finished && !mesaViews.has(g.id);
}
function attackOutcome(g, d) {
  if (!d.attack && !d.strength) return 'Sin ciudades ni caballeros activos. Sin cambios de puntos.';
  const names = new Intl.ListFormat('es').format(d.affected.map(id => esc(g.players.find(p => p.id === id).name)));
  if (!names) return 'Todas las ciudades están protegidas.';
  if (d.safe) return d.affected.length === 1 ? `${names} gana 1 punto de Defensor.` : `Empate entre ${names}. Cada uno roba una carta de progreso.`;
  return d.affected.length === 1 ? `${names} pierde una ciudad y recupera un poblado.` : `${names} pierden una ciudad cada uno y recuperan un poblado.`;
}
function bankDefense(g) {
  const d = E.defense(g), gap = d.attack - d.strength;
  const status = !d.attack && !d.strength ? 'Sin fuerza' : d.safe ? 'Resiste' : gap === 1 ? 'Falta 1' : `Faltan ${gap}`;
  const single = d.affected.length===1 && g.players.find(p=>p.id===d.affected[0]);
  const outcome = d.affected.length > 1
    ? (d.safe ? `Empate · ${d.affected.length} roban carta de progreso` : `${d.affected.length} pierden una ciudad`)
    : single ? esc(single.name)+(d.safe?' gana 1 PV':' pierde 1 ciudad') : attackOutcome(g,d);
  return `<section class="bank-defense" aria-label="Defensa de Catán" aria-live="polite">
    <div class="bank-balance ${d.safe ? 'safe' : ''}">
      <div><span>Defensa <b>${d.strength}</b></span><span>Bárbaros <b>${d.attack}</b></span><strong>${status}</strong></div>
      <div class="bank-meter"><i style="width:${d.attack ? Math.min(100,100*d.strength/d.attack) : 0}%"></i></div>
      <p>${(g.barbarianSteps||0)>=E.voyage?'Ataque · ':'Si atacan · '}${outcome}</p>
      ${bankView(g)?fleetControl(g):''}
    </div>
  </section>`;
}
function bankRow(g, p) {
  const s = g.stats[p.id], name = esc(p.name), total = E.total(g,p.id), goal=E.goalFor(g,p.id), knights = g.config.citiesKnights;
  const build = (key,label,action,disabled) => `<button type="button" class="bank-build" data-action="bank-move" data-id="${p.id}" data-key="${key}" aria-label="${name}, ${action}. Cantidad actual ${s[key]}" ${disabled?'disabled':''}>
      <span>${label}</span><b>${s[key]}</b></button>`;
  return `<article class="bank-row" style="--player-color:${piece(p)}">
    <div class="bank-top">
      <button class="bank-player" type="button" data-action="edit-player" data-id="${p.id}" aria-label="Abrir ficha de ${name}, ${fmt(total)} puntos">
        <span>${name} ${icon('edit')}</span>
        ${bankMode(g)==='knights'?`<small>${s.basic+s.strong+s.mighty}/${E.knightStates(s).filter(Boolean).length} activos · Fuerza ${E.knightStrength(s)}</small>`:''}
        ${bankMode(g)==='sea'?`<small>${s.scenario} PV especiales</small>`:''}
        ${bankMode(g)==='trade'?`<small>${tradeShort(g,s)}</small>`:''}
        ${bankMode(g)==='awards'&&E.cardLimit(g)?`<small>${s.vpCards} ${E.countsKnights(g.config)?'PV en cartas':s.vpCards===1?'carta':'cartas'}${E.hasFleet(g.config)?' · Defensor +'+s.defender:''}</small>`:''}
        <strong class="${total===goal-1?'near':total>=goal?'goal':''}">${fmt(total)} <small>${total===goal-1?'· a 1':total>=goal?'· Meta':'PV'}</small></strong>
      </button>
      ${build('settlements','+ Poblado','sumar poblado',s.settlements>=5 || s.settlements+s.cities>=9)}
      ${build('cities',s.settlements>5?'Restaurar':'↑ Ciudad','mejorar un poblado a ciudad',s.settlements<=(g.config.tradeMap==='invasion'?s.lostTowns:0) || s.cities>=4)}
    </div>
    ${knights ? knightButtons(p,s) : ''}
    ${g.config.seafarers ? seaButtons(g,p) : ''}
    ${g.config.tradeMap&&['trade','all'].includes(bankMode(g))?tradeButtons(g,p):''}
    ${['all','awards'].includes(bankMode(g))?awardButtons(g,p):''}
  </article>`;
}
function bankHTML(g,h) {
  const knights = g.config.citiesKnights, reached = E.reached(g);
  const mode=bankMode(g);
  const tip={
    build:'↑ Ciudad reemplaza un poblado · Nombre abre la ficha',
    trade:tradeHint(g.config),
    sea:g.config.tradeMap==='cargo'?'Nueva isla ya incluye el poblado':'Nueva isla ya incluye el poblado · Ruta +2 PV',
    knights:'Gris · libre　Ámbar · inactivo　Verde · activo',
    awards:E.countsKnights(g.config)?'Cada toque suma un caballero jugado':g.config.tradeMap==='invasion'&&!knights?'Asigna aquí la Gran ruta si corresponde':knights?'Imprenta y Constitución · una de cada una':'Las cartas ocultas solo se ven en Banco y en la ficha',
    all:'Toca el nombre para corregir la ficha'
  }[mode];
  return `${catanHeading(g)}
    <div class="bank-summary">
      ${E.hasFleet(g.config)&&mode!=='trade' ? bankDefense(g) : ''}
      ${bankFilterBar(g)}
      <div class="move-line"><button type="button" data-action="moves" id="bank-tip" aria-label="Últimos movimientos" title="Historial">${esc(g.moves?.at(-1)||tip)}</button>${turnControl(g)}</div>
    </div>
    ${g.config.tradeMap==='cargo'&&['trade','all'].includes(mode)?roadBar(g):''}
    <div class="sr-only" id="bank-update"  role="status"></div>
    <div class="bank-grid" data-controls="${bankMode(g)}">${g.players.map(p => bankRow(g,p)).join('')}</div>
    ${knights&&(g.barbarianSteps||0)>=E.voyage?button('ck-back-step','Corregir último avance del barco','ghost wide'):''}
    ${knights&&['all','knights'].includes(mode)?`<div class="ck-tools">${button('ck-promotions','Ascender','secondary')}${button('ck-retire','Retirar','secondary ret-open','aria-label="Retirar caballero"')}${button('knight-help','Estados','ghost')}</div>`:''}
    <div class="bank-bar">
      <button class="icon-btn" data-action="undo" aria-label="Deshacer último cambio" ${h.undo.length?'':'disabled'}>${icon('undo')}</button>
      <button class="icon-btn" data-action="redo" aria-label="Rehacer último cambio" ${h.redo.length?'':'disabled'}>${icon('redo')}</button>
      ${E.hasFleet(g.config) ? button('resolve-attack',(g.barbarianSteps||0)>=E.voyage?'¡Ataque!':'Resolver ataque','secondary') : ''}
      ${button('finish',reached?'Victoria':'Finalizar','',reached?'aria-label="Confirmar victoria en su turno"':'')}
    </div>
    ${g.config.tradeMap && ['trade','all'].includes(mode)?`<p class="bank-hint">${tradeHint(g.config)} Toca el nombre para corregir.</p>`:''}
    ${g.config.seafarers && g.config.tradeMap!=='cargo' && ['sea','all'].includes(mode)?'<p class="bank-hint">Nueva isla incluye el poblado. Toca Gran ruta comercial para asignar, transferir o quitar sus 2 PV.</p>':''}
    ${['awards','all'].includes(mode)?`<p class="bank-hint">${knights?'Mercader pasa al nuevo titular. Toca Metrópolis para elegir el área.':g.config.tradeMap==='invasion'?'No se usa Mayor ejército.':'Mayor ejército exige al menos 3 caballeros jugados. Anota las cartas secretas al revelarlas.'} ${!g.config.seafarers&&g.config.tradeMap!=='cargo'?'Gran ruta exige 5 tramos continuos.':''} ${g.config.harbor?'Capitán exige 3 puntos de puerto.':''}</p>`:''}
    ${reached?'<p class="bank-hint">Confirma la victoria en el turno de quien ganó.</p>':''}`;
}
function recordBankMove(el) {
  const {id,key,slot} = el.dataset;
  if (!bankView(game())) return;
  const focus = document.activeElement === el;
  commit(next => E.bankMove(next,id,key,Number(slot)));
  const g = game(), s = g.stats[id], name = g.players.find(p => p.id === id).name;
  const action = key === 'cities' ? 'Poblado mejorado a ciudad' : 'Nuevo poblado';
  const notice = slot === undefined ? `${name}. ${action}. ${fmt(E.total(g,id))} puntos.` : `${name}. Fuerza ${E.knightStrength(s)}.`;
  $('#bank-update').textContent = notice;
  if (focus) {
    const selector = `[data-id="${id}"][data-key="${key}"]${slot === undefined ? '' : `[data-slot="${slot}"]`}`;
    $(selector)?.focus({preventScroll:true});
  }
}
function gameHTML() {
  const g = game(), m = E.MODES[g.mode], isRound = E.kind(g) === 'rounds', h = histories.get(g.id) || {undo:[],redo:[]};
  if (g.mode==='catan' && !g.finished) return bankView(g)?bankHTML(g,h):tableHTML(g);
  const rows = E.ranking(g), leaders = rows.filter(p=>p.rank===1), ended = atEnd(g);
  const winner = g.winnerId ? g.players.filter(p=>p.id===g.winnerId) : leaders;
  const pending = Object.values(g.draft).some(v=>v !== '');
  const entering=isRound&&!ended&&!g.finished;
  const heading = `<div class="page-heading game-heading">${isRound&&!g.finished?`<button class="icon-btn" data-action="nav" data-view="home" aria-label="Inicio">${icon('back')}</button>`:''}<div><div class="game-title"><span class="game-icon">${icon(m.icon)}</span><h1>${esc(g.name)}</h1></div><div class="game-subtitle"><span class="badge green">${g.finished ? 'Finalizada' : isRound ? (E.hasCariocaPlan(g) ? (E.cariocaProgress(g).objective ? `Ronda ${E.cariocaProgress(g).index+1} de ${E.cariocaProgress(g).total}` : 'Rondas completadas') : `Ronda ${g.rounds.length + 1}`) : 'En juego'}</span><span class="badge">${g.mode==='catan'?'Victoria en su turno':(g.config.order==='low'?'Menor':'Mayor')+' puntaje gana'}</span>${g.config.target ? `<span class="badge">Meta · ${fmt(g.winnerId?E.goalFor(g,g.winnerId):g.config.target)}</span>` : ''}</div></div><div class="toolbar"><button class="icon-btn" data-action="game-menu" aria-label="Opciones de partida">${icon('more')}</button></div></div>`;
  return `${heading} ${g.mode==='catan'&&g.config.tradeMap?`<p class="ck-map">${E.tradeMaps[g.config.tradeMap].name}</p>`:''} ${draftBanner(g)} ${excludedNotice(g)}
  ${g.mode==='seven'&&!g.finished?button('pick-column','Anotar por categoría','secondary wide'):''}
  ${entering?scorePad(g)+'<p id="round-error" class="error" role="alert"></p>':''}
  ${g.finished ? `<section class="panel finish-banner"><p class="eyebrow">RESULTADO FINAL</p><h2>${winner.length > 1 ? 'Empate: ' : 'Victoria de '}${winner.map(p=>esc(p.name)).join(' y ')}</h2><p class="small">${g.mode === 'catan' && g.winnerId ? 'Victoria confirmada en su turno.' : `${fmt(leaders[0].total)} puntos${g.mode === 'seven' ? ' · desempate por monedas aplicado' : ''}.`}</p>${button('quick-rematch','Revancha')} ${button('rematch','Cambiar mesa','secondary')} ${button('reopen','Corregir resultado','ghost')}</section>` : ended ? `<section class="panel finish-banner"><p class="eyebrow">${E.reached(g) ? 'META ALCANZADA' : 'ÚLTIMA RONDA GUARDADA'}</p><h2>${g.mode === 'catan' ? 'Confirma la victoria en su turno' : 'La partida está lista para cerrar'}</h2><p class="small">${g.mode === 'catan' ? 'Llegar a la meta fuera de tu turno no declara la victoria.' : 'Revisa los puntos y finaliza para guardar el resultado.'}</p></section>` : ''}
  ${g.finished?`<p class="time-line">${timeLabel(g)}</p>`:''}
  ${isRound&&(!g.finished || E.hasCariocaPlan(g)) ? `<div class="sticky-actions ${entering&&g.mode!=='uno'?'multi':''}"><button class="icon-btn" data-action="undo" aria-label="Deshacer último cambio" ${h.undo.length?'':'disabled'}>${icon('undo')}</button><button class="icon-btn" data-action="redo" aria-label="Rehacer último cambio" ${h.redo.length?'':'disabled'}>${icon('redo')}</button>${g.finished ? button('reopen','Corregir resultado','secondary') : isRound && !ended ? `${g.mode!=='uno'?button('zero','Vacíos a 0','secondary'):''}<button class="btn" type="submit" form="round-form">Guardar ronda</button>` : button('finish',`${icon('check')} Finalizar partida`,'')}</div>` : ''}
  ${cariocaPlanHTML(g)}
  ${entering?'<details class="fold"><summary>Ver clasificación</summary>':''}
  <div class="game-layout ${isRound ? '' : 'sheet'}"><section class="panel rounds-ranking"><div class="section-top"><h2>La mesa</h2><span class="badge">${g.players.length} jugadores</span></div><div class="scoreboard">${rankHTML(g)}</div>${g.mode === 'catan' ? '<p class="hint" style="margin-top:14px">Incluye las cartas de victoria al revisar el total. Los puntos ocultos se muestran en esta pantalla.</p>' : ''}</section>
  </div>${entering?"</details>":""}
  ${g.mode==='catan' && E.hasFleet(g.config) ? defenseHTML(g) : ''}

  ${!isRound&&!g.finished ? `<div class="sticky-actions">
    <button class="icon-btn" data-action="undo" aria-label="Deshacer último cambio" ${h.undo.length?'':'disabled'}>${icon('undo')}</button>
    <button class="icon-btn" data-action="redo" aria-label="Rehacer último cambio" ${h.redo.length?'':'disabled'}>${icon('redo')}</button>
    ${button('finish','Finalizar partida','')}</div>` : ''}
  ${isRound ? `<section class="panel history"><div class="section-top"><h2>Historial de rondas</h2><span class="badge">${g.rounds.length} guardadas</span></div>${g.rounds.length ? g.rounds.map((r,i)=>`<div class="history-item"><div><strong>${esc(E.roundLabel(g,r))} ${i>=E.scoringCount(g)?"· Fuera del resultado":""}</strong>${E.hasCariocaPlan(g) ? `<p class="hint">${esc(g.config.cariocaRounds.find(o=>o.id===r.objectiveId).description)}</p>` : ''}<small>${g.players.map(p=>`${esc(p.name)}: ${r.scores[p.id]>0?'+':''}${fmt(r.scores[p.id])}`).join(' · ')}</small></div>${!g.finished ? `<button class="icon-btn" data-action="edit-round" data-index="${i}" aria-label="Editar ${esc(E.roundLabel(g,r))}">${icon('edit')}</button>` : ''}</div>`).reverse().join('') : `<div class="empty">${icon('history')}<strong>Aquí empieza la historia.</strong>Las rondas que guardes aparecerán aquí.</div>`}</section>` : ''}
  <p class="footnote">${icon('shield')} ${pending ? 'Borrador de ronda guardado en este dispositivo.' : 'Tus cambios se guardan en este dispositivo.'}</p>`;
}
function defenseHTML(g) {
  const d = E.defense(g), explanation = attackOutcome(g,d);
  return `<section class="panel history"><div class="section-top"><h2>Defensa de Catán</h2><span class="badge ${d.safe?'green':''}">${d.safe?'La isla resiste':'Defensa insuficiente'}</span></div><div class="defense-grid"><div class="metric"><span>Fuerza bárbara</span><strong>${d.attack}</strong></div><div class="metric"><span>Fuerza de caballeros activos</span><strong>${d.strength}</strong></div></div><p class="hint">Cada ciudad, incluidas las metrópolis, cuenta una sola vez.</p><p class="note" style="margin-top:14px">${explanation}</p>${!g.finished ? button('resolve-attack','Resolver ataque y desactivar caballeros','secondary wide','style="margin-top:15px"'+(!d.attack?' disabled':'')) : ''}</section>`;
}
function libraryHTML() {
  return `<div class="page-heading"><div><p class="eyebrow">LAS BUENAS PARTIDAS SE RECUERDAN</p><h1 style="margin-top:8px">Mis partidas</h1></div><button class="icon-btn" data-action="import" aria-label="Importar una partida">${icon('upload')}</button></div>${button("stats","Estadísticas de jugadores","secondary wide stats-btn")}<p class="hint" style="margin-bottom:22px">Guardadas en este navegador. Exporta una copia para llevarlas a otro dispositivo.</p><div class="library-grid">${data.games.length ? [...data.games].sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)).map(g=>`<section class="panel saved-game"><div class="section-top"><span class="game-icon">${icon(E.MODES[g.mode].icon)}</span><span class="badge ${g.finished?'':'green'}">${g.finished?'Finalizada':'En curso'}</span></div><div><h2>${esc(g.name)}</h2><p class="small muted" style="margin-top:8px">${new Date(g.updatedAt).toLocaleDateString('es-CL')} · ${g.players.length} participantes</p><p class="small muted">${g.players.map(p=>esc(p.name)).join(', ')}</p></div><div class="toolbar">${button('open',g.finished?'Ver resultado':'Continuar','',`data-id="${g.id}"`)}<button class="icon-btn" data-action="export" data-id="${g.id}" aria-label="Exportar ${esc(g.name)}">${icon('download')}</button><button class="icon-btn danger" data-action="delete" data-id="${g.id}" aria-label="Eliminar ${esc(g.name)}">${icon('close')}</button></div></section>`).join('') : `<section class="panel empty">${icon('history')}<strong>Tu próxima partida empieza aquí.</strong><p>Elige un juego y se guardará automáticamente.</p>${button('nav','Elegir juego','','data-view="home" style="margin-top:18px"')}</section>`}</div>${installPrompt ? button('install','Añadir a la pantalla de inicio','secondary','style="margin-top:20px"') : ''}`;
}
function helpHTML() {
  return `<div class="intro"><p class="eyebrow">REGLAS CLARAS, CUENTAS TRANQUILAS</p><h1>Una ayuda en la mesa.</h1><p>Lo necesario para empezar y saber qué se calcula.</p></div><div class="rules-list">
  <details open><summary>Banco de Mercaderes · 1.3.0</summary><p>En Carro, toca Peaje y elige quién cobra. Ajusta la cantidad antes de tocar el nombre si recorriste varios tramos de la misma persona. Puedes deshacer el pago completo.</p><p>Elige uno de los tres bárbaros para registrar su tramo o moverlo. Identifica cada tramo con un nombre corto o un número. En «Mov.» puedes consultar los costes. Los PM indican movimiento y el dado muestra la tirada mínima de expulsión.</p><p>Sin Ciudades y Caballeros, usa «+ Caballero» en Logros o registra la carta al mover el bárbaro. Usa una sola opción por carta. Con Ciudades y Caballeros, selecciona el caballero activo que expulsa y quedará inactivo.</p></details>
  <details><summary>Mercaderes y Bárbaros · 1.2.0</summary><p>En Catán, activa Mercaderes y Bárbaros. Elige un escenario y de 3 a 6 jugadores. Para usar solo esa expansión, toca «Jugar solo con esta expansión». La pestaña del Banco cambia según el escenario. Mesa muestra el resultado.</p><p>En Carro, Entrega registra los puntos y el oro según las mejoras. Usa Peaje para transferir oro y los botones de oro para ajustar el saldo. En Ríos, anota el oro de la colocación inicial. En Costa, registra los prisioneros y los edificios ocupados o liberados. La ficha permite corregir cantidades. Verifica sobre el tablero las rutas y las conexiones.</p><p>Con 5 o 6 jugadores, toca la pareja de asientos para avanzar el turno. Si juegas con las tres expansiones, introduce la meta acordada.</p><p>En Pescadores, la bota cambia la meta individual. La combinación publicada con Ciudades y Caballeros usa un punto menos. Puedes elegir un punto más según tu edición. En Caravana cuentan los edificios entre dos tramos. En el escenario de carromatos, ajusta las cartas de victoria en Nombre y otras reglas según el mazo de tu caja.</p><p><a href="https://www.catan.com/traders-barbarians" target="_blank" rel="noopener">Reglas y combinaciones de Mercaderes y Bárbaros</a></p></details>
  <details><summary>Novedades de la versión 1.1.1</summary><p>En Banco, entra en Caballeros y toca Retirar. Selecciona la ficha, revisa el motivo y confirma. Si usas Desertor puedes colocar el reemplazo. Si un atacante desplaza al caballero y no hay dónde reubicarlo, selecciona el atacante para desactivarlo. Deshacer revierte la jugada completa.</p>
  <p>En las rondas puedes completar los campos vacíos con cero. Los totales se actualizan al escribir. Pulsa Guardar ronda para confirmarlos. En UNO cuentan las manos hasta la primera que alcanza la meta.</p>
  <p>Si sales de una ficha con Atrás, se conserva un borrador. Ábrelo y elige Guardar o Descartar antes de seguir. En 7 Wonders puedes completar una categoría para toda la mesa.</p>
  <p>En Catán toca la línea bajo las pestañas para consultar los movimientos. Con 5 o 6 jugadores puedes elegir los turnos por parejas en el menú. Toca los números para avanzar si los asientos siguen el orden de juego.</p>
  <p>En Mis partidas consulta tus estadísticas. Usa los mismos nombres para agrupar resultados. El tiempo registra los minutos con la partida en pantalla desde esta versión.</p></details>
  <details><summary>Tu primera partida, en tres pasos</summary><ol class="help-list"><li>Elige el juego, escribe los nombres y revisa quién gana.</li><li>En rondas, anota los puntos y pulsa «Guardar ronda». En Catán y 7 Wonders, toca a un jugador para abrir su ficha.</li><li>Revisa la clasificación y pulsa «Finalizar partida». Puedes corregir el resultado o jugar una revancha.</li></ol></details>
  <details><summary>Guardar, corregir y recuperar</summary><p>Las partidas y los borradores de rondas se guardan en este navegador. En las fichas, pulsa «Guardar puntos» para aplicar. «Deshacer» y «Rehacer» recuerdan los últimos 40 cambios mientras la aplicación esté abierta. Puedes editar cualquier ronda desde su historial.</p><p>En «Mis partidas», la flecha hacia abajo descarga una copia; la flecha hacia arriba la recupera. Borrar los datos del navegador elimina las partidas locales. El archivo de copia permite conservarlas. No hay sincronización entre dispositivos.</p><p>Con una primera carga completa desde un servidor compatible, la aplicación queda disponible sin conexión. Para tenerla a mano, usa «Añadir a pantalla de inicio» en el menú del navegador.</p></details>
  <details><summary>Catán · 3 a 6 jugadores y Navegantes</summary><p>Elige la cantidad de jugadores, sus colores y las expansiones. La meta sugerida para los cuatro primeros mapas sigue la edición 2025. Capitán del puerto aumenta la meta en 1 PV. Al combinar Navegantes con Ciudades y Caballeros se añaden dos puntos a la meta del escenario. Puedes cambiarla según tu edición.</p><p>En Banco → Navegantes, «Nueva isla» registra el primer poblado y, cuando corresponda, la bonificación del mapa. Comprueba la bonificación en el tablero antes de confirmar. La ruta combina caminos y barcos conectados por un poblado o ciudad propios. Revisa en el tablero que haya al menos 5 tramos continuos. «Gran ruta comercial» asigna 2 PV, los transfiere al nuevo titular o los retira al volver a tocar al titular actual. «Puntos especiales» suma 1 PV por toque. Puedes corregir el total en la ficha.</p><p>Un toque en un escudo disponible de nivel 1 contrata la ficha inactiva. Los toques posteriores cambian su actividad. Usa Ascender para promoverla sin cambiar su estado. Para partidas antiguas, indica las fichas inactivas desde «Corregir caballeros».</p></details>
  <details><summary>Catán · Logros y cartas</summary><p>En Logros marca Imprenta y Constitución al recibirlas. Cada una vale 1 PV y se muestra en Mesa. Toca Mercader para pasar su punto al nuevo titular. En Metrópolis elige Ciencia, Comercio o Política. El primer nivel 4 otorga 2 PV y el primer nivel 5 asegura o transfiere la pieza. Verifica los niveles en el tablero.</p><p>Sin Ciudades y Caballeros, las cartas de victoria son secretas. Anótalas al revelarlas. El Mayor ejército exige 3 caballeros jugados y la ruta más larga requiere 5 tramos continuos. Para arrebatar un logro supera al titular. Si se interrumpe la ruta, revisa quién la conserva. Toca de nuevo al titular para retirar un logro transferible.</p></details>
  <details><summary>Catán · Modo Banco</summary><p>Banco conserva el orden de los jugadores. En Construir toca «+ Poblado» para construir o «↑ Ciudad» para cambiar un poblado por una ciudad. Cada acción suma un punto y se guarda al instante. Para anotar una ciudad inicial sin descontar un poblado, toca el nombre y usa la ficha.</p><p>En Ciudades y Caballeros, cada escudo representa un caballero. Tócalo para activarlo o desactivarlo. El número indica su fuerza. Avanza el barco solo con el símbolo de barco del dado de eventos. Al llegar a 7 revisa el resultado antes de confirmar. Al confirmar un ataque se aplican los cambios a toda la mesa. Puedes deshacerlos juntos.</p><p>En «Mesa» ves la clasificación. Mesa oculta las cartas secretas del juego base hasta el cierre. Toca el nombre para ajustar cartas, metrópolis, logros o cualquier otro dato.</p></details>
  <details><summary>Catán: ciudades, metrópolis y victoria</summary><p>Los poblados valen 1 punto y las ciudades 2. En «Ciudades» cuenta también las que tienen metrópolis: cada metrópolis añade 2 puntos, pero no añade otra ciudad a la fuerza bárbara. Con Ciudades y Caballeros no se cuenta Mayor Ejército.</p><p>Las bonificaciones exclusivas se transfieren al nuevo titular. Solo hay tres metrópolis. Las rutas y la elegibilidad de los logros se comprueban en el tablero; esta aplicación lleva su puntuación. La victoria debe confirmarse en el turno del jugador.</p><p>Un empate de los mayores defensores da cartas de progreso, no puntos de Defensor. Al resolver un ataque se aplican el punto o la pérdida de ciudad y se desactivan los caballeros. Las decisiones sobre cartas y el tablero se realizan en la mesa.</p><p><a href="https://www.catan.com/sites/default/files/2021-06/catan_c_k_2020_rule_book_200708.pdf" target="_blank" rel="noopener">Reglas oficiales de Ciudades y Caballeros</a></p></details>
  <details><summary>7 Wonders: ciencia y desempate</summary><p>Para el juego clásico de 3 a 7 jugadores. Cada 3 monedas dan 1 punto; los símbolos de ciencia puntúan al cuadrado y cada conjunto de tres tipos añade 7. Los comodines se asignan buscando el máximo total.</p><p>Los puntos de cartas y Maravilla se ingresan ya calculados según su texto. En empate se comparan las monedas restantes; si también empatan, comparten posición. En «Expansiones y ajustes» puedes anotar puntos de Líderes, Ciudades y deudas. Los efectos especiales de expansiones, como modificar la ciencia, se anotan como ajuste; no se interpretan automáticamente. No es una calculadora de Duel ni de Architects.</p><p><a href="https://www.rprod.com/en/games/7-wonders" target="_blank" rel="noopener">7 Wonders · reglas del editor</a></p></details>
  <details><summary>UNO: puntúa quien gana la mano</summary><p>La variante clásica da todos los puntos de las cartas restantes a quien terminó su mano: cartas numéricas por su valor, acciones de +2, salto y cambio de sentido por 20, comodines clásicos por 50. La meta habitual es 500. «Contar cartas» hace esta suma y la prepara para el ganador.</p><p>Las ediciones especiales pueden cambiar los valores. Para acumular penalizaciones por jugador, usa «Tu propio juego» con menor puntaje y una meta acordada.</p><p><a href="https://service.mattel.com/instruction_sheets/M2062-0920.pdf" target="_blank" rel="noopener">Reglas de UNO · Mattel</a></p></details>
  <details><summary>Carioca, dominó y juegos de tu mesa</summary><p>Carioca ofrece la secuencia de 10 rondas elegida para esta mesa: dos tríos; un trío y una escala; dos escalas; tres tríos; dos tríos y una escala; un trío y dos escalas; tres escalas; cuatro tríos; Escala sucia; Escala real. La partida corta usa las primeras siete. Puedes personalizar nombres, descripciones y orden antes de empezar. Gana el menor puntaje; la última ronda muestra el resultado automáticamente.</p><p>En esta variante, Escala sucia permite mezclar pintas del as al rey; Escala real exige una misma pinta. Son descripciones editables, no reglas universales. La lista de rondas marca cuál está pendiente y los objetivos se conservan al corregir puntos. Las partidas antiguas sin objetivos continúan con sus reglas originales.</p><p> Dominó permite anotar por persona o equipo y ajustar la meta. Ambos son marcadores: los valores de las cartas, fichas y cierres se acuerdan en la mesa según su variante.</p><p>En «Tu propio juego» puedes elegir rondas o hasta 16 categorías. Cada categoría multiplica la cantidad por su valor, incluso valores negativos para penalizaciones. Guarda las reglas para reutilizarlas.</p></details>
  <details><summary>Metas, rondas y empates</summary><p>Una meta se alcanza cuando cualquier participante llega o supera ese total, incluso si gana el menor puntaje. Si varias personas superan la meta en una ronda, la clasificación determina el resultado. Una cantidad de rondas de 0 significa que no hay límite configurado.</p><p>Los empates comparten posición y victoria; el orden de la lista no decide un ganador. Catán permite confirmar al jugador que gana en su propio turno.</p></details></div><p class="footnote">A la mesa es un marcador independiente, sin afiliación con los editores.</p>`;
}

function commit(change, message, redraw = true) {
  trackTime();
  const previous = E.clone(game());
  const next = E.clone(previous);
  change(next);
  next.updatedAt = new Date().toISOString();
  E.checkChange(previous,next);
  recordChange(previous,next,message);
  const valid = E.validateGame(next);
  const h = histories.get(valid.id) || { undo: [], redo: [] };
  h.undo.push(previous); if (h.undo.length > 40) h.undo.shift(); h.redo = [];
  histories.set(valid.id, h);
  data.games[data.games.findIndex(g=>g.id === valid.id)] = valid;
  save(); if (redraw) render(); if (message) toast(message);
}
function undo(redo = false) {
  const draft=game().players.find(p=>pendingFor(game(),p.id));
  if(draft)return editPlayer(draft.id);
  const h = histories.get(gameId); if (!h) return;
  const from = redo ? h.redo : h.undo, to = redo ? h.undo : h.redo;
  if (!from.length) return;
  to.push(E.clone(game()));
  const restored = from.pop(); restored.playMs=game().playMs||0; restored.updatedAt = new Date().toISOString();
  data.games[data.games.findIndex(g=>g.id===gameId)] = restored;
  save(); render(); toast(redo ? 'Cambio rehecho.' : 'Cambio deshecho.');
}
let returnFocus = null;
function openDialog(title, body, footer = '', onSubmit = null) {
  const dialog = $('#dialog');
  dialog.classList.remove('ret-picker');
  if (!dialog.open) returnFocus = document.activeElement;
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2><button class="icon-btn" data-action="close-dialog" type="button" aria-label="Cerrar">${icon('close')}</button></div>${onSubmit ? '<form id="dialog-form">' : ''}<div class="dialog-body">${body}<p id="dialog-error" class="error editor-error" role="alert"></p></div>${footer ? `<div class="dialog-foot">${footer}</div>` : ''}${onSubmit ? '</form>' : ''}`;
  if (onSubmit) $('#dialog-form').onsubmit = event => { event.preventDefault(); try { onSubmit(new FormData(event.target)); } catch(e) { $('#dialog-error').textContent = e.message; } };
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function closeDialog() {
  const dialog = $('#dialog'); if (!dialog.open) return;
  dialog.close(); editor = null;
  if (returnFocus?.isConnected) returnFocus.focus({preventScroll:true});
  else $('#main')?.focus({preventScroll:true});
}
function confirmAction(title, text, label, action) {
  editor = null;
  openDialog(title, `<p>${text}</p>`, `${button('close-dialog','Cancelar','secondary')}<button class="btn" type="submit">${label}</button>`, () => { action(); closeDialog(); });
}
function sheetField(key, label, note = '', min = 0, max = 999999) {
  return `<div class="stepper-field"><div class="stepper-label"><label for="stat-${key}">${esc(label)}</label>${note?`<small>${esc(note)}</small>`:''}</div><div class="stepper"><button type="button" data-action="step" data-key="${key}" data-delta="-1" aria-label="Restar uno a ${esc(label)}">−</button><input id="stat-${key}" name="${key}" data-stat="${key}" type="number" inputmode="numeric" step="1" min="${min}" max="${max}" value="${editor.stats[key] ?? 0}" required><button type="button" data-action="step" data-key="${key}" data-delta="1" aria-label="Sumar uno a ${esc(label)}">+</button></div></div>`;
}
const sheetToggle = (key,label,note) => `<label class="check"><input type="checkbox" name="${key}" data-stat="${key}" ${editor.stats[key]?'checked':''}><span><strong>${label}</strong><small class="muted">${note}</small></span></label>`;
function editPlayer(id) {
  const g = game();
  const cached=g.players.find(x=>pendingFor(g,x.id));
  if(cached){
    const previous=pendingFor(g,cached.id);
    if(g.mode==='seven'&&previous.col&&Object.hasOwn(sevenLabels,previous.col))return editColumn(previous.col);
    id=cached.id
  }
  const p=g.players.find(p=>p.id===id);
  editor = { id, stats: E.clone(g.stats[id]) };
  let fields = '';
  if (g.mode === 'catan') {
    const c = g.config;
    fields = `<section class="editor-section"><h3>En el tablero</h3>
    ${sheetField('settlements','Poblados',editor.stats.settlements>5?'Reconstruye primero la ciudad tumbada.':'1 PV por poblado.',0,Math.max(5,editor.stats.settlements))}
    ${sheetField('cities','Ciudades','El + mejora un poblado y el − lo devuelve. Incluye metrópolis.',0,4)}
    <label class="check"><input type="checkbox" id="raw-counts"><span>Corregir cantidades<small class="muted">Permite cambiar el número de ciudades sin descontar poblados.</small></span></label>
    ${!c.citiesKnights&&E.cardLimit(g)?sheetField('vpCards','Cartas de victoria','Ocultas en Mesa durante la partida.',0,Math.max(editor.stats.vpCards,E.cardLimit(g))):''}
    ${c.seafarers||c.other?sheetField('scenario',c.seafarers?'Puntos especiales':'PV de escenario','Solo bonificaciones, sin contar el poblado.'):''}</section>
    ${tradeFields(c)}
    ${c.citiesKnights?namedFields(editor.stats):''}
    ${E.countsKnights(c)&&!c.harbor?'':`<section class="editor-section"><h3>Logros exclusivos</h3>${c.tradeMap==='cargo'?'':sheetToggle('longestRoad', c.seafarers?'Gran ruta comercial · +2':'Gran carretera / ruta comercial · +2', 'Asigna según la ruta continua del tablero.')}${!c.citiesKnights&&!E.countsKnights(c)&&c.tradeMap!=='invasion'?sheetToggle('largestArmy','Mayor ejército · +2','Al menos 3 caballeros jugados; aplica las reglas de empate.'):''}${c.harbor?sheetToggle('harborCaptain','Capitán del puerto · +2','Solo con este escenario habilitado.'):''}${c.citiesKnights?sheetToggle('merchant','Mercader · +1','Para quien controla actualmente al Mercader.'):''}<p class="hint">Si el logro cambia de dueño, se quita automáticamente al anterior.</p></section>`}
    ${E.hasFleet(c)?`<section class="editor-section">${sheetField('defender','Puntos de Defensor','1 por defensa en solitario.')}</section>`:''}${c.citiesKnights?knightEditor(editor.stats):''}
    <section class="editor-section">${sheetField('custom','Ajuste de puntos','Corrección positiva o negativa.',-999999)}</section>`;
  } else if (g.mode === 'seven') {
    fields = `<section class="editor-section"><h3>Puntos directos</h3>${[['wonder','Maravilla'],['civil','Cartas civiles (azules)'],['commercial','Cartas comerciales (amarillas)'],['guilds','Gremios (morados)']].map(([k,l])=>sheetField(k,l,'Anota los puntos, no el número de cartas.')).join('')}</section>
    <section class="editor-section"><h3>Tesorería</h3>${sheetField('coins','Monedas restantes','Cada 3 monedas = 1 punto; también desempatan.')}</section>
    <section class="editor-section"><h3>Conflictos militares</h3>${[['defeat','Fichas de derrota','−1 punto cada una.'],['victory1','Fichas de victoria I','+1 punto cada una.'],['victory3','Fichas de victoria II','+3 puntos cada una.'],['victory5','Fichas de victoria III','+5 puntos cada una.']].map(([k,l,n])=>sheetField(k,l,n)).join('')}</section>
    <section class="editor-section"><h3>Ciencia</h3>${[['scienceTablet','Tablillas'],['scienceGear','Engranajes'],['scienceCompass','Compases']].map(([k,l])=>sheetField(k,l,'Cantidad de símbolos.',0,99)).join('')}${sheetField('scienceWild','Símbolos a elección','Buscamos la mejor combinación posible.',0,20)}<p class="note" id="science-result" style="margin-top:14px"></p></section>
    <details class="editor-section"><summary>Expansiones y ajustes</summary><p class="hint" style="margin-top:12px">Anota los puntos ya resueltos de las cartas. Los efectos especiales se añaden como ajuste.</p>${sheetField('leaders','Líderes')}${sheetField('cities','Ciudades')}${sheetField('debt','Deudas','Puntos que se descuentan.')}${sheetField('extra','Otros ajustes','Incluye efectos especiales no calculados arriba.',-999999)}</details>`;
  } else {
    fields = `<p class="hint">Anota las cantidades. Cada valor se multiplica por los puntos de su categoría.</p>${g.config.categories.map(c=>sheetField(c.id,c.name,`${c.factor} puntos por unidad.`,-999999)).join('')}`;
  }
  openDialog(`${esc(p.name)} <span class="sr-only">· puntuación</span>`, `<div class="editor-total"><span>Total de ${esc(p.name)}</span><strong id="editor-total">${fmt(E.total(g,id))}</strong></div>${fields}<div class="breakdown" id="breakdown"></div>`, `${button('close-dialog','Cancelar','secondary')}<button class="btn" type="submit">${icon('check')} Guardar puntos</button>`, () => {
    const updated = readEditor();
    commit(next => {
      if (g.mode === 'catan') for (const k of ['longestRoad','largestArmy','harborCaptain','merchant']) if (updated[k]) next.players.forEach(p=>{ next.stats[p.id][k] = false; });
      if(g.mode==='catan' && g.config.tradeMap==='fishing' && updated.boot)next.players.forEach(p=>{next.stats[p.id].boot=false});
      next.stats[id] = updated;
      if(next.mode==='catan' && E.countsKnights(next.config))E.resolveArmy(next);
    }, p.name+' · Ficha guardada');
    dropPending(g.id,id);save();
    closeDialog();render();
  });
  if (g.mode==='catan') $('#stat-cities').readOnly=true;
  editor.initial=JSON.stringify(sheetValues());
  restoreSheet(g,id);
  updateEditorPreview();
}
function readEditor() {
  const stats = E.clone(editor.stats);
  document.querySelectorAll('[data-stat]').forEach(input => { stats[input.dataset.stat] = input.type === 'checkbox' ? input.checked : E.integer(input.value,Number(input.min),Number(input.max)); });
  if (game().mode === 'catan') {
    if (game().config.citiesKnights) readNamedFields(stats);
    if (game().config.citiesKnights) E.setKnights(stats,Array.from(document.querySelectorAll('[data-knight]'),input=>Number(input.value)));
    if(E.oldArmy(game())?.id===editor.id && !stats.playedKnights) delete stats.playedKnights;
    E.validateCatan(stats);
  }
  return stats;
}
function updateEditorPreview() {
  storeSheet();
  try {
    const stats = readEditor(), candidate = E.clone(game()); candidate.stats[editor.id] = stats;
    if(candidate.mode==='catan'){
      if(candidate.config.tradeMap==='fishing'&&stats.boot) candidate.players.forEach(p=>{candidate.stats[p.id].boot=p.id===editor.id});
      E.validateTrade(candidate);
      E.checkChange(game(),candidate);
    }
    $('#editor-total').textContent = fmt(E.total(candidate,editor.id));
    $('#breakdown').innerHTML = Object.entries(E.parts(candidate,editor.id)).filter(([,v])=>v!==0).map(([k,v])=>`<span>${esc(k)}: ${fmt(v)}</span>`).join('');
    if ($('#science-result')) { const science = E.science(stats); $('#science-result').textContent = `Ciencia: ${fmt(science.score)} puntos. Mejor combinación: ${science.counts[0]} tablillas, ${science.counts[1]} engranajes y ${science.counts[2]} compases.`; }
    $('#dialog-error').textContent = '';
  } catch(e) { $('#dialog-error').textContent = e.message; $('#editor-total').textContent = '—'; }
}
function readRound() {
  const scores = {}, missing = [];
  const bad=Array.from(document.querySelectorAll('#round-form input')).find(f=>!f.validity.valid);
  if(bad){bad.focus();throw Error('Revisa el valor de '+game().players.find(p=>p.id===bad.name).name+'.')}
  const empty=Array.from(document.querySelectorAll('#round-form input')).find(f=>f.value==='');
  if(empty && (game().mode!=='uno'||!Array.from(document.querySelectorAll('#round-form input')).some(f=>f.value!==''))){
    empty.focus();empty.scrollIntoView({block:'center'});
    throw Error('Falta anotar a '+game().players.find(p=>p.id===empty.name).name+'.');
  }
  game().players.forEach(p=>{ const input = $(`#round-${p.id}`); if (!input.value.trim()) missing.push(p.name); else scores[p.id] = E.integer(input.value,game().mode==='uno'?0:-999999); });
  if (missing.length === game().players.length) throw Error('Anota al menos un puntaje antes de guardar.');
  if (game().mode !== 'uno' && missing.length) throw Error(`Faltan los puntos de ${missing.join(', ')}. Escribe 0 si no anotaron.`);
  game().players.forEach(p=>{ scores[p.id] ??= 0; });
  return scores;
}
function draftInput(input) {
  const g = game(), id = input.name;
  try {
    if(input.validity.badInput)throw Error('Completa el número.');
    if (input.value !== '') E.integer(input.value,g.mode==='uno'?0:-999999);
    g.draft[id] = input.value; g.updatedAt = new Date().toISOString();
    const preview = $(`#preview-${id}`); if(preview)preview.textContent=fmt(E.total(g,id)+Number(input.value));
    roundProgress();
    $('#round-error').textContent = ''; save();
  } catch(e) { $('#round-error').textContent = e.message; }
}
function editRound(index) {
  const g = game(), r = g.rounds[index];
  openDialog(`Editar ${esc(E.roundLabel(g,r))}`, `${roundDescription(g,r)}<p class="hint" style="margin-bottom:16px">El total de todas las rondas se recalculará.</p><div class="stack">${g.players.map(p=>numberField(p.id,esc(p.name),r.scores[p.id],'',g.mode==='uno'?0:-999999)).join('')}</div>`, `${button('delete-round','Eliminar ronda','ghost danger',`data-index="${index}"`)}<button class="btn" type="submit">Guardar cambios</button>`, f=>{
    const scores = Object.fromEntries(g.players.map(p=>[p.id,E.integer(f.get(p.id),g.mode==='uno'?0:-999999)]));
    commit(next=>{next.rounds[index].scores=scores;},'Ronda corregida.'); closeDialog();
  });
}
function finishGame() {
  const g=game();
  const openSheet=g.players.find(p=>pendingFor(g,p.id));
  if(openSheet){closeDialog();editPlayer(openSheet.id);return}
  const progress=E.cariocaProgress(g);
  if(progress?.objective)throw Error(`Quedan ${progress.total-progress.completed} rondas por guardar. El resultado aparecerá al completar la secuencia.`);
  if (Object.values(g.draft).some(v=>v!=='')) return toast('Guarda o borra los puntos pendientes de la ronda antes de finalizar.');
  if (g.mode==='catan') {
    const eligible = g.players.filter(p=>E.total(g,p.id)>=E.goalFor(g,p.id));
    if (!eligible.length) return toast('Todavía nadie alcanzó la meta de Catán. La partida queda guardada y puedes continuar después.');
    openDialog('Confirmar victoria de Catán', `<p class="hint">Elige a quien alcanzó la meta en su turno.${g.players.length>4?' En turnos por parejas, confirma quién la alcanzó primero en su propia fase.':''}</p><div class="field" style="margin-top:18px"><label for="winner">Ganador en su turno</label><select id="winner" name="winner">${eligible.map(p=>`<option value="${p.id}">${esc(p.name)} · ${fmt(E.total(g,p.id))} puntos</option>`).join('')}</select></div>`, '<button class="btn" type="submit">Confirmar victoria</button>', f=>{commit(n=>{n.finished=true;n.winnerId=f.get('winner');},'Resultado guardado.');closeDialog();});
  } else confirmAction('Finalizar partida','El resultado quedará guardado en «Mis partidas». Podrás corregirlo cuando lo necesites.','Guardar resultado',()=>commit(n=>{n.finished=true;},'Resultado guardado.'));
}
function resolveAttack() {
  const g=game();
  if (g.mode!=='catan' || g.finished || !E.hasFleet(g.config)) return;
  const d=E.defense(g);
  const early=(g.barbarianSteps||0)<E.voyage;
  const sideways=!d.safe && d.affected.some(id=>g.stats[id].settlements>=5);
  const first=g.attacks===0;
  const title=early?'¿Llegó el barco en el tablero?':'Ataque bárbaro';
  const forecast=E.clone(g);
  E.resolveCatanAttack(forecast);
  const result=d.affected.length ? d.affected.map(id=>{
    const p=g.players.find(x=>x.id===id);
    const effect=d.safe?(d.affected.length>1?'Carta de progreso':'Defensor +1 PV'):'Ciudad → poblado';
    return `<div class="ck-effect" style="--piece:${piece(p)}"><span><b>${esc(p.name)}</b><small>${effect}</small></span><strong>${fmt(E.total(g,id))} → ${fmt(E.total(forecast,id))} PV</strong></div>`;
  }).join(''):`<p>${attackOutcome(g,d)}</p>`;
  const info=[
    early?'El contador marca '+(g.barbarianSteps||0)+'/'+E.voyage+'. Confirma solo si llegó en el tablero.':'',
    d.safe && d.affected.length>1?'Empate. Cada defensor indicado elige un mazo y roba una carta de progreso.':'',
    sideways?'Si faltan poblados, tumba la ciudad. Debes reconstruirla primero.':'',
    'Desactiva los caballeros y devuelve el barco al inicio.',
    first&&g.config.tradeMap!=='cargo'?'Primer ataque. Coloca el ladrón en el desierto'+(g.config.seafarers?' y el pirata según el escenario':'')+'.':''
  ];
  openDialog(title,`<p class="ck-verdict">Defensa ${d.strength} · Bárbaros ${d.attack}</p>${result}
    ${info.filter(Boolean).map(t=>`<p class="hint">${t}</p>`).join('')}`,
    button('close-dialog','Cancelar','secondary')+'<button class="btn" type="submit">Resolver ataque</button>',()=>{
      commit(E.resolveCatanAttack,'Ataque resuelto · Puedes deshacerlo.');
      closeDialog();
    });
}
function unoHelper() {
  const g=game(); if(atEnd(g))return;
  openDialog('Contar cartas de UNO', `<p class="hint" style="margin-bottom:18px">Cuenta las cartas que quedaron en las manos de todos los demás.</p><div class="stack"><div class="field"><label for="uno-winner">Quién ganó la mano</label><select id="uno-winner" name="winner">${g.players.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>${numberField('numbers','Suma de cartas numéricas',0,'Suma los valores impresos, del 0 al 9.')}${numberField('actions','Cantidad de cartas de acción',0,'+2, salto y cambio de sentido: 20 puntos cada una.')}${numberField('wilds','Cantidad de comodines clásicos',0,'Comodín y +4: 50 puntos cada uno.')}<p class="note" id="uno-total">Total de la mano: 0 puntos</p><p class="hint">Al aplicar se reemplaza el borrador de esta ronda. Las ediciones especiales pueden tener otros valores.</p></div>`, '<button class="btn" type="submit">Aplicar a esta ronda</button>', f=>{
    const total=E.integer(f.get('numbers'),0)+20*E.integer(f.get('actions'),0)+50*E.integer(f.get('wilds'),0); E.integer(total,0);
    commit(n=>{n.draft=Object.fromEntries(n.players.map(p=>[p.id,p.id===f.get('winner')?String(total):'0']));},'Puntos preparados. Guarda la ronda para sumarlos.');closeDialog();
  });
}
function download(contents, name, type) {
  const url=URL.createObjectURL(new Blob([contents],{type}));
  const link=document.createElement('a');link.href=url;link.download=name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportGame(id) { const g=data.games.find(g=>g.id===id); download(JSON.stringify({ app:'A la mesa',version:2,game:g },null,2),`a-la-mesa-${g.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9-]/g,'-').slice(0,40)}.json`,'application/json'); }
function exportCSV() {
  const g=game(), safeCell=v=>`"${String(v).replace(/^[=+@\-\t\r]/,"'$&").replace(/"/g,'""')}"`;
  const rows = [['Participante','Posición','Total',...(g.mode==='catan'?['Victoria confirmada']:[]),...(g.mode==='seven'?['Monedas']:[])],...E.ranking(g).map(p=>[p.name,p.rank,p.total,...(g.mode==='catan'?[p.id===g.winnerId?'Sí':'']:[]),...(g.mode==='seven'?[p.coins]:[])])];
  if(E.kind(g)==='rounds') { rows.push([],['Ronda',...(E.hasCariocaPlan(g)?['Objetivo','Descripción']:[]),...g.players.map(p=>p.name)]);g.rounds.forEach((r,i)=>{const plan=g.config.cariocaRounds;const index=plan?.findIndex(o=>o.id===r.objectiveId);rows.push([i>=E.scoringCount(g)?(i+1)+' (excluida)':E.hasCariocaPlan(g)?index+1:i+1,...(E.hasCariocaPlan(g)?[plan[index].name,plan[index].description]:[]),...g.players.map(p=>r.scores[p.id])]);}); }
  else { const categories=Object.keys(E.parts(g,g.players[0].id));rows.push([],['Participante',...categories]);g.players.forEach(p=>rows.push([p.name,...categories.map(k=>E.parts(g,p.id)[k])])); }
  download('\uFEFF'+rows.map(row=>row.map(safeCell).join(';')).join('\r\n'),'resultado-a-la-mesa.csv','text/csv;charset=utf-8');
}
function importGame() {
  const input=document.createElement('input');input.type='file';input.accept='.json,application/json';
  input.onchange=async()=>{
    try {
      const file=input.files[0]; if(!file)return;if(file.size>2000000)throw Error('La copia es demasiado grande. El máximo es de 2 MB.');
      const parsed=JSON.parse(await file.text()), imported=E.validateGame(parsed.game);
      if(data.games.length>=30)throw Error('Ya hay 30 partidas. Exporta y elimina alguna antes de importar otra.');
      const duplicate=data.games.some(g=>g.id===imported.id); imported.id=uid(); if(duplicate)imported.name=`${imported.name.slice(0,52)} (copia)`;
      imported.updatedAt=new Date().toISOString();data.games.unshift(imported);data.activeId=imported.id;gameId=imported.id;save();go('game');toast('Partida recuperada.');
    }catch(e){toast(e instanceof SyntaxError?'El archivo no contiene una copia válida.':e.message);}
  };input.click();
}
function gameMenu() {
  trackTime();
  const g=game();
  openDialog('Opciones de partida',`<div class="stack">${menuExtras(g)}${g.mode==='catan'&&g.config.seafarers?`<p class="hint">Navegantes · ${seaName(g.config,g.players.length)} · Meta de ${g.config.target} PV</p>`:''}${!g.finished?button('finish',`${icon('check')} Finalizar partida`,'wide'):''}${Object.values(g.draft).some(v=>v!=='')?button('clear-draft','Borrar puntos pendientes de la ronda','secondary wide'):''}${button('rename','Editar nombre y participantes','secondary wide')}${button('export',`${icon('download')} Descargar copia de la partida`,'secondary wide',`data-id="${g.id}"`)}${button('csv','Exportar resultado a Excel (CSV)','secondary wide')}${button('rematch','Nueva partida con esta mesa','secondary wide')}${button('nav','Guardar y volver al inicio','secondary wide','data-view="home"')}${button('rules','Ver ayuda del juego','ghost wide')}</div>`);
}
function renamePlayers() {
  const g=game();
  openDialog('Nombres de la mesa', `<div class="stack"><div class="field"><label for="rename-game">Partida</label><input id="rename-game" name="title" value="${esc(g.name)}" maxlength="60" required></div>${g.players.map((p,i)=>`<div class="field"><label for="rename-${p.id}">Participante ${i+1}</label><input id="rename-${p.id}" name="${p.id}" value="${esc(p.name)}" maxlength="28" required></div>`).join('')}</div>`, '<button class="btn" type="submit">Guardar nombres</button>', f=>{commit(n=>{n.name=f.get('title').trim();n.players.forEach(p=>p.name=f.get(p.id).trim());},'Nombres actualizados.');closeDialog();});
}

document.addEventListener('click', event=>{
  const el=event.target.closest('[data-action]');if(!el||el.disabled)return;
  const action=el.dataset.action;
  try {
    if (view==='game' && game()?.mode==='catan' && !game().finished && game().config.citiesKnights &&
        game().barbarianSteps>=E.voyage && ['ck-road','ck-trade','ck-retire','ck-retire-slot','ck-knight','ck-promote','ck-promotions','ck-award','ck-take','bank-move','edit-player','sea-move','finish'].includes(action)) {
      return resolveAttack();
    }
    if(view==='game'&&game()?.mode==='catan'&&['ck-road','ck-trade','ck-retire','ck-retire-slot','ck-promotions','ck-knight','ck-promote','ck-award','ck-take','bank-move','sea-move','resolve-attack','ck-advance'].includes(action)){
      const p=game().players.find(p=>pendingFor(game(),p.id));
      if(p){closeDialog();editPlayer(p.id);return}
    }
    if(mobileAction(action,el))return;
    if(action==='nav')go(el.dataset.view);
    else if(action==='theme'){data.theme=data.theme==='dark'?'light':'dark';save();render();}
    else if(action==='choose-mode')startSetup(el.dataset.mode);
    else if(action==='template')startSetup('custom',data.templates[Number(el.dataset.index)]);
    else if(action==='add-player') {readSetup();const max=setup.mode==='catan'?6:setup.mode==='seven'?7:setup.mode==='uno'?10:12;if(setup.players.length>=max)throw Error(`Este modo admite hasta ${max} participantes.`);let n=1;while(setup.players.some(p=>p.name===`Jugador ${n}`))n++;setup.players.push({id:uid(),name:`Jugador ${n}`,color:setup.players.length});render();const added=$(`#name-${setup.players.at(-1).id}`);added.focus();added.select();}
    else if(action==='remove-player'){readSetup();setup.players=setup.players.filter(p=>p.id!==el.dataset.id);render();}
    else if(action==='add-category'){readSetup();if(setup.config.categories.length>=16)throw Error('Puedes usar hasta 16 categorías.');setup.config.categories.push({id:uid(),name:`Categoría ${setup.config.categories.length+1}`,factor:1});render();}
    else if(action==='remove-category'){readSetup();setup.config.categories=setup.config.categories.filter(c=>c.id!==el.dataset.id);render();}
    else if(action==='add-objective'){
      readSetup(); const c=setup.config;
      if(c.cariocaRounds.length>=50)throw Error('Puedes usar hasta 50 rondas.');
      c.cariocaRounds.push({id:uid(),name:'Nueva combinación',description:'Describe qué debe completar cada jugador.'});
      c.cariocaVariant='custom';c.roundLimit=c.cariocaRounds.length;render();
      const field=$(`#objective-name-${c.cariocaRounds.at(-1).id}`);field.focus();field.select();
    }
    else if(action==='remove-objective'){
      readSetup();const c=setup.config;
      if(c.cariocaRounds.length===1)throw Error('Conserva al menos una ronda.');
      c.cariocaRounds=c.cariocaRounds.filter(r=>r.id!==el.dataset.id);c.cariocaVariant='custom';c.roundLimit=c.cariocaRounds.length;render();
    }
    else if(action==='move-objective'){
      readSetup();const c=setup.config,i=Number(el.dataset.index),j=i+Number(el.dataset.direction);
      if(j<0||j>=c.cariocaRounds.length)return;
      [c.cariocaRounds[i],c.cariocaRounds[j]]=[c.cariocaRounds[j],c.cariocaRounds[i]];c.cariocaVariant='custom';render();
      document.querySelector(`[data-action="move-objective"][data-index="${j}"][data-direction="${el.dataset.direction}"]`)?.focus();
    }
    else if(action==='open'){gameId=el.dataset.id;data.activeId=gameId;save();go('game');}
    else if(action==='close-dialog')leaveSheet();
    else if(action==='catan-view'){
      if(el.dataset.view==='table') mesaViews.add(gameId); else mesaViews.delete(gameId);
      render();
      $('.bank-tabs [aria-pressed="true"]').focus({preventScroll:true});
      window.scrollTo({top:0});
    }
    else if(action.startsWith('ck-')||action==='sea-move')catanAction(action,el);
    else if(action==='bank-move')recordBankMove(el);
    else if(action==='edit-player')editPlayer(el.dataset.id);
    else if(action==='step')ckStep(el);
    else if(action==='sign'){const input=$(`#round-${el.dataset.id}`);input.value=-E.integer(input.value||0);draftInput(input);input.focus();}
    else if(action==='undo')undo();
    else if(action==='redo')undo(true);
    else if(action==='edit-round')editRound(Number(el.dataset.index));
    else if(action==='delete-round'){const i=Number(el.dataset.index);confirmAction(`Eliminar ${esc(E.roundLabel(game(),game().rounds[i]))}`, E.hasCariocaPlan(game()) ? 'Este objetivo volverá a quedar pendiente. Las demás rondas conservarán sus objetivos. Puedes deshacerlo.' : 'Se recalcularán todos los totales. Puedes deshacerlo.','Eliminar ronda',()=>commit(n=>{n.rounds.splice(i,1);},'Ronda eliminada.'));}
    else if(action==='finish')finishGame();
    else if(action==='reopen')commit(n=>{n.finished=false;n.winnerId=null;},'Ya puedes corregir la partida.');
    else if(action==='resolve-attack')resolveAttack();
    else if(action==='uno-helper')unoHelper();
    else if(action==='game-menu')gameMenu();
    else if(action==='clear-draft')confirmAction('Borrar borrador de ronda','Las rondas guardadas se conservan. Solo se borrarán los puntos que aún no sumaste.','Borrar borrador',()=>commit(n=>{n.draft={};},'Borrador eliminado.'));
    else if(action==='rename')renamePlayers();
    else if(action==='rules')go('help');
    else if(action==='export')exportGame(el.dataset.id);
    else if(action==='csv')exportCSV();
    else if(action==='import')importGame();
    else if(action==='delete'){const id=el.dataset.id;const g=data.games.find(g=>g.id===id);confirmAction('Eliminar partida',`Se eliminará «${esc(g.name)}» de este dispositivo. Descarga una copia si quieres conservarla.`,'Eliminar',()=>{data.pending=(data.pending||[]).filter(p=>p.g!==id);data.games=data.games.filter(g=>g.id!==id);histories.delete(id);mesaViews.delete(id);bankFilters.delete(id);if(data.activeId===id)data.activeId=null;save();render();toast('Partida eliminada.');});}
    else if(action==='rematch'){const g=game();startSetup(g.mode,{name:g.name,config:g.config});setup.players=E.clone(g.players);if(g.mode==='catan')initCatanSetup(setup,g,true);render();}
    else if(action==='install'&&installPrompt){installPrompt.prompt();installPrompt=null;}
  } catch(e) { const target=$('#dialog[open] #dialog-error') || $('#setup-error');if(target)target.textContent=e.message;else toast(e.message); }
});
document.addEventListener('submit', event=>{
  if(event.target.id==='setup-form') {
    event.preventDefault();
    try {
      readSetup();if(data.games.length>=30)throw Error('Ya tienes 30 partidas. Exporta y elimina alguna desde «Mis partidas».');
      const g=E.newGame(uid(),setup.mode,setup.name,setup.players,setup.config);
      if(setup.saveTemplate && setup.mode==='custom') {
        const index=data.templates.findIndex(t=>t.name.toLocaleLowerCase()===setup.name.toLocaleLowerCase());
        if(index<0&&data.templates.length>=12)throw Error('Ya tienes 12 juegos guardados. Usa el mismo nombre para actualizar uno.');
        const template={name:setup.name,config:E.clone(setup.config)}; if(index>=0)data.templates[index]=template;else data.templates.push(template);
      }
      data.games.unshift(g);gameId=g.id;data.activeId=g.id;save();go('game');toast('La mesa está lista.');
    }catch(e){$('#setup-error').textContent=e.message;$('#setup-error').scrollIntoView({block:'center'});}
  } else if(event.target.id==='round-form') {
    event.preventDefault();
    try {
      if(game().finished||atEnd(game()))return;
      const scores=readRound();commit(n=>E.appendRound(n,uid(),scores),'Ronda guardada.'); window.scrollTo(0,0);
      if(game().finished && E.hasCariocaPlan(game())){
        const result=$('.finish-banner');result.tabIndex=-1;result.scrollIntoView({block:'start'});result.focus({preventScroll:true});
      }
    }catch(e){$('#round-error').textContent=e.message;}
  }
});
document.addEventListener('input',event=>{
  if(event.target.closest('#round-form') && event.target.matches('input'))draftInput(event.target);
  if(event.target.matches('[data-stat]'))updateEditorPreview();
  if($('#uno-total')&&event.target.closest('#dialog-form')){
    try {const f=new FormData($('#dialog-form'));$('#uno-total').textContent=`Total de la mano: ${fmt(E.integer(f.get('numbers'),0)+20*E.integer(f.get('actions'),0)+50*E.integer(f.get('wilds'),0))} puntos`;}catch {$('#uno-total').textContent='Revisa las cantidades.';}
  }
});
document.addEventListener('change',event=>{
  if(event.target.id==='raw-counts') $('#stat-cities').readOnly=!event.target.checked;
  if(event.target.matches('[data-knight],[data-progress],[data-metro],#clear-metro,#clear-progress'))updateEditorPreview();
  if(event.target.closest('.ck-setup')){
    try { catanSetupChange(event.target); } catch(e) { $('#setup-error').textContent=e.message; }
    return;
  }
  if(event.target.id==='carioca-variant'){
    try {
      const variant=event.target.value;readSetup();const c=setup.config;
      if(variant==='custom'){c.cariocaRounds??=E.cariocaPreset();}
      else if(['ten','seven'].includes(variant))c.cariocaRounds=E.cariocaPreset(variant);
      else return;
      c.cariocaVariant=variant;c.roundLimit=c.cariocaRounds.length;c.target=0;c.order='low';render();
      $('#carioca-variant').focus();
    }catch(e){$('#setup-error').textContent=e.message;}
  }
  if(event.target.closest('#setup-form')&&event.target.id==='custom-kind'){
    try {readSetup();if(setup.config.kind==='sheet'&&!setup.config.categories.length)setup.config.categories=[{id:uid(),name:'Categoría 1',factor:1}];render();}catch(e){$('#setup-error').textContent=e.message;}
  }
});
$('#dialog').addEventListener('cancel',event=>{event.preventDefault();leaveSheet();});
$('#dialog').addEventListener('click',event=>{if(event.target===$('#dialog')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)leaveSheet();}});
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;if(view==='library')render();});
window.addEventListener('storage',event=>{if(event.key===KEY&&event.newValue!==lastSavedRaw){storageConflict=true;save();toast('La partida cambió en otra pestaña. Exporta tus cambios y recarga para continuar.');}});

// Compact entry keeps seat order fixed even when standings change.
function scorePad(g){
  const uno=g.mode==='uno', free=g.mode==='free',plan=E.cariocaProgress(g);
  return `<section class="pad">
    <div class="pad-head"><strong>${esc(plan?.objective?.name || (uno?'Ganador de la mano':g.mode==='domino'?'Puntos de la mano':'Anotar puntos'))}</strong>
    ${uno?button('uno-helper','Contar cartas','secondary'):plan?button('objective','Objetivo','ghost'):''}</div>
    <form id="round-form" novalidate>
    <div class="entry labels"><span>${g.mode==='domino'?'Equipo / jugador':'Jugador'}</span><span>Ronda</span><span>Total</span></div>
    ${g.players.map((p,i)=>`<div class="entry round-entry">
      <label for="round-${p.id}">${esc(p.name)}</label>
      <div class="entry-value">${!uno?`<button type="button" data-action="sign" data-id="${p.id}" aria-label="Cambiar signo para ${esc(p.name)}">±</button>`:''}
      <input id="round-${p.id}" name="${p.id}" type="number" inputmode="numeric" enterkeyhint="${i===g.players.length-1?'done':'next'}" min="${uno?0:-999999}" max="999999" placeholder="—" value="${esc(g.draft[p.id]??'')}">
      </div><strong id="preview-${p.id}">${fmt(E.total(g,p.id)+Number(g.draft[p.id]||0))}</strong>
      ${free?`<div class="increments">${[-1,1,5,10].map(n=>button('inc',n>0?'+'+n:'−1','secondary',`data-n="${n}" data-id="${p.id}"`)).join('')}</div>`:''}</div>`).join('')}
      <p id="pad-count">${uno?'Anota solo a quien ganó.':'El total incluye el borrador.'}</p>
    </form></section>`;
}
function roundProgress(){
  const el=$('#pad-count');
  if(!el||game().mode==='uno')return;
  const n=Array.from(document.querySelectorAll('#round-form input')).filter(f=>f.value==='').length;
  el.textContent=n?`Por anotar · ${n}`:'Lista para guardar';
}
function excludedNotice(g){
  const n=E.scoringCount(g);
  return n===g.rounds.length?'':`<p class="note">La meta se alcanzó en la mano ${n}. Se conservan ${g.rounds.length-n} manos posteriores fuera del resultado. Para corregirlas, abre el historial.</p>`;
}
function playerPicker(){
  const names=new Map();
  for(const g of data.games)for(const p of g.players){
    const key=p.name.toLocaleLowerCase();
    if(/^jugador \d+$/i.test(key))continue;
    names.set(key,{name:p.name,count:(names.get(key)?.count||0)+1});
  }
  if(!names.size)return '';
  const options=Array.from(names.values()).sort((a,b)=>b.count-a.count).slice(0,24);
  return `<details class="frequent"><summary>Jugadores frecuentes</summary><p class="hint">Elige el asiento y toca un nombre.</p>
  <select aria-label="Asiento" id="pick-seat">${setup.players.map((p,i)=>`<option value="${i}">${i+1} · ${esc(p.name)}</option>`).join('')}</select>
  <div>${options.map(p=>button('pick-player',esc(p.name),'secondary',`data-name="${esc(p.name)}"`)).join('')}</div></details>`;
}
function statsDialog(mode='all'){
  const list=data.games.filter(g=>g.finished&&(mode==='all'||g.mode===mode));
  const a=new Map();
  for(const g of list){
    const rank=E.ranking(g),shared=rank.filter(p=>p.rank===1).length>1;
    for(const p of rank){
      const k=p.name.toLocaleLowerCase(),v=a.get(k)||{name:p.name,n:0,win:0,tie:0,pts:0};
      v.n++;v.pts+=p.total;
      if(p.rank===1){if(shared)v.tie++;else v.win++}
      a.set(k,v);
    }
  }
  const rows=Array.from(a.values()).sort((x,y)=>y.win-x.win||y.tie-x.tie||y.n-x.n);
  openDialog('Estadísticas',`<select id="stats-mode" aria-label="Juego"><option value="all">Todos los juegos</option>${Object.entries(E.MODES).map(([k,m])=>`<option value="${k}" ${mode===k?'selected':''}>${m.name}</option>`).join('')}</select>
  <p class="hint">${list.length} partidas finalizadas en el dispositivo. Se agrupan por nombre. Los empates se cuentan por separado.</p>
  ${rows.map(v=>`<div class="logrow"><strong>${esc(v.name)}</strong><p>${v.n} jugadas · ${v.win} ganadas · ${v.tie} empates${mode!=='all'?' · '+fmt(v.pts)+' puntos':''}</p></div>`).join('')||'<p>Termina una partida para ver el resumen.</p>'}`);
  $('#stats-mode').onchange=e=>statsDialog(e.target.value);
}
function recordChange(prev,g,message){
  if(E.kind(g)!=='sheet')return;
  const changes=[];
  for(const p of g.players){
    const a=prev.stats[p.id],b=g.stats[p.id];
    const delta=E.total(g,p.id)-E.total(prev,p.id);
    if(!delta && JSON.stringify(a)===JSON.stringify(b))continue;
    const labels=[];
    if(g.mode==='catan'){
      if(g.config.tradeMap==='rivers' && E.wealth(prev,a)!==E.wealth(g,b))labels.push('Riqueza');
      if(b.cities>a.cities&&b.settlements<a.settlements)labels.push('Poblado → ciudad');
      else if(b.cities<a.cities&&b.settlements>a.settlements)labels.push('Ciudad → poblado');
      else if(b.settlements>a.settlements)labels.push('Poblado');
      if(E.knightStrength(a)!==E.knightStrength(b))labels.push('Fuerza '+E.knightStrength(b));
    }
    changes.push(p.name+' · '+(labels.join(' · ')||'Ficha')+(delta?' '+(delta>0?'+':'')+delta+(g.mode==='catan'?' PV':' pts'):''));
  }
  let text=message;
  if(g.attacks>prev.attacks)text='Ataque '+g.attacks;
  if((g.barbarianSteps||0)>(prev.barbarianSteps||0))text='Barco bárbaro · '+g.barbarianSteps+'/7';
  if(changes.length && (!text||text.includes('Ficha guardada')||text==='Puntos guardados.'))text=changes.join(' / ');
  else if(changes.length>1||g.attacks>prev.attacks)text=(text||'')+' · '+changes.join(' / ');
  if(text)g.moves=[...(prev.moves||[]),text.slice(0,390)].slice(-80);
}
function movesDialog(){
  const g=game();
  openDialog('Últimos movimientos',`<p class="hint">Se conservan los últimos 80 cambios. Deshacer revierte el último cambio de esta sesión.</p>
  ${[...(g.moves||[])].reverse().map((m,i)=>`<div class="logrow">${i===0?'<b>Último · </b>':''}${esc(m)}</div>`).join('')||'<p>Aún no hay movimientos registrados.</p>'}`);
}
function turnControl(g){
  if(g.seat===undefined||g.players.length<5)return '';
  return button('turn-next',`${g.seat+1} + ${(g.seat+3)%g.players.length+1} ›`,'turn','aria-label="Avanzar turno por parejas"');
}
function menuExtras(g){
  const pair=g.mode==='catan'&&g.players.length>=5&&!g.finished;
  return `<strong class="time-line">${timeLabel(g)}</strong>
    ${E.kind(g)==='sheet'?button('moves','Historial de movimientos','secondary wide'):''}
    ${pair?`<label>Turnos por parejas<select id="turn-seat"><option value="-1">Sin indicador</option>${g.players.map((p,i)=>`<option value="${i}" ${g.seat===i?'selected':''}>${i+1}. ${esc(p.name)} + ${esc(g.players[(i+3)%g.players.length].name)}</option>`).join('')}</select></label><small>En Banco, toca los números de asiento para avanzar la pareja.</small>`:''}
    ${window.MesaAndroid?`<label>Pantalla encendida<select id="keep-mode">${[['auto','Solo en Mesa de Catán'],['on','Durante cualquier partida'],['off','Usar el ajuste del teléfono']].map(([k,t])=>`<option value="${k}" ${(data.keep||'auto')===k?'selected':''}>${t}</option>`).join('')}</select></label>`:''}`;
}
document.addEventListener('change',e=>{
  if(e.target.id==='keep-mode'){data.keep=e.target.value;save();render()}
  if(e.target.id==='turn-seat'){
    const i=Number(e.target.value);
    commit(g=>{if(i<0)delete g.seat;else g.seat=i},i<0?'Indicador desactivado':'Turno de '+game().players[i].name);closeDialog();
  }
});
let timerId=null,timerStart=0;
function trackTime(){
  const g=data.games.find(x=>x.id===timerId);
  const now=Date.now();
  if(g&&!g.finished)g.playMs=(g.playMs||0)+Math.max(0,now-timerStart);
  timerStart=now;
}
function syncTimer(){
  const id=view==='game'&&!document.hidden&&game()&&!game().finished?gameId:null;
  if(id===timerId)return;
  if(timerId){trackTime();save()}
  timerId=id;timerStart=Date.now();
}
function timeLabel(g){
  const n=Math.floor((g.playMs||0)/1000);
  return n||!g.finished?'Tiempo en pantalla · '+Math.floor(n/60)+' min '+n%60+' s':'Sin tiempo registrado';
}
document.addEventListener('visibilitychange',syncTimer);
setInterval(()=>{if(timerId){trackTime();save();const el=$('#dialog .time-line');if(el)el.textContent=timeLabel(game())}},30000);


function pendingFor(g,id){return (data.pending||[]).find(p=>p.g===g.id&&p.id===id)}
function dropPending(g,id){data.pending=(data.pending||[]).filter(p=>p.g!==g||p.id!==id)}
function draftBanner(g){
  const p=g.players.find(p=>pendingFor(g,p.id));
  return p&&!g.finished?button('edit-player','Borrador · '+esc(sevenLabels[pendingFor(g,p.id).col]||p.name),'secondary wide',`data-id="${p.id}"`):'';
}
function sheetInputs(){return Array.from(document.querySelectorAll('#dialog-form input,#dialog-form select'))}
function sheetValues(){return sheetInputs().map(f=>f.type==='checkbox'?f.checked:f.value)}
function storeSheet(){
  if(!editor?.initial||!$('#editor-total'))return;
  const g=game(),controls=sheetValues();
  dropPending(g.id,editor.id);
  if(JSON.stringify(controls)!==editor.initial)data.pending.push({g:g.id,id:editor.id,base:editor.initial,col:editor.col,controls});
  save();
}
function restoreSheet(g,id){
  let draft=pendingFor(g,id);
  const inputs=sheetInputs();
  // Up to 1.2.0 the form used a manual army toggle after the three wagon fields.
  if(draft && g.mode==='catan' && E.countsKnights(g.config) && draft.base!==editor.initial){
    const start=inputs.findIndex(el=>el.dataset.stat==='playedKnights');
    const migrate=values=>{
      if(start<0 || !Array.isArray(values) || typeof values[start+3]!=='boolean')return values;
      const copy=values.slice();
      copy.splice(start+3,1);
      copy.splice(start,0,'0');
      return copy;
    };
    try{
      const base=JSON.parse(draft.base);
      if(typeof base[start+3]==='boolean' && JSON.stringify(migrate(base))===editor.initial){
        const changed=draft.controls[start+3]!==base[start+3];
        draft={...draft,base:editor.initial,controls:migrate(draft.controls)};
        if(changed)$('#stat-playedKnights').closest('.editor-section').insertAdjacentHTML('afterbegin','<p class="note">Tu borrador cambiaba Mayor ejército. Confirma cuántas cartas se han jugado.</p>');
      }
    }catch{ /* Ignore an incompatible old draft. */ }
  }
  if(draft&&draft.base===editor.initial&&draft.controls.length===inputs.length){
    inputs.forEach((el,i)=>{if(el.type==='checkbox')el.checked=draft.controls[i];else el.value=draft.controls[i]});
    if($('#raw-counts'))$('#stat-cities').readOnly=!$('#raw-counts').checked;
    $('#editor-total').parentElement.insertAdjacentHTML('afterend','<p class="note">Borrador recuperado. Guarda para aplicar al marcador.</p>');
  }
  const cancel=$('#dialog-form [data-action=close-dialog]');
  cancel.dataset.action='discard-sheet';cancel.textContent='Descartar';
}
function leaveSheet(){
  if(editor?.initial){
    storeSheet();
    const pending=pendingFor(game(),editor.id);
    closeDialog();render();
    if(pending)toast(storageError?'Revisa el almacenamiento':'Borrador guardado · Abre la ficha para continuar');
  }else closeDialog();
}
function mobileAction(a,el){
  const g=game();
  if(a==='knight-help')openDialog('Estados de caballeros','<p>Gris indica una ficha libre, ámbar un caballero inactivo y verde uno activo. El número del escudo indica su fuerza.</p><p>Toca un escudo libre de nivel 1 para contratar. Vuelve a tocarlo para activar. Para ascender, toca una ficha libre del nivel siguiente.</p><p>Retirar devuelve la ficha a la reserva. Úsalo con Desertor o si un desplazamiento deja al caballero sin lugar. Para desactivar una ficha, solo tócala en Banco.</p>');
  else if(a==='teams')teams();
  else if(a==='pick-column')categoryPicker();
  else if(a==='column')editColumn(el.dataset.k);
  else if(a==='inc'||a==='zero'){
    const inputs=Array.from(document.querySelectorAll('#round-form input'));
    if(a==='zero' && inputs.every(f=>f.value===''))throw Error('Anota un puntaje antes de completar los ceros.');
    for(const f of inputs){
      if(a==='inc'&&f.name===el.dataset.id)f.value=E.integer(Number(f.value)+Number(el.dataset.n));
      else if(a==='zero'&&f.value===''&&!f.validity.badInput)f.value=0;
      else continue;
      draftInput(f);
    }
  }else if(a==='objective')openDialog('Objetivo de la ronda',roundDescription(g));
  else if(a==='stats')statsDialog();
  else if(a==='moves')movesDialog();
  else if(a==='turn-next'){
    const i=(g.seat+1)%g.players.length;
    commit(n=>{n.seat=i},'Turno de '+g.players[i].name+' y '+g.players[(i+3)%g.players.length].name);
  }else if(a==='discard-sheet'){
    dropPending(g.id,editor.id);save();closeDialog();render()
  }else if(a==='pick-player'){
    const fields=Array.from(document.querySelectorAll('.player-edit input')),sel=$('#pick-seat'),i=Number(sel.value);
    const other=fields.find(f=>f.value.trim().toLocaleLowerCase()===el.dataset.name.toLocaleLowerCase());
    if(other)other.value=fields[i].value;
    fields[i].value=el.dataset.name;
    fields.forEach((f,j)=>sel.options[j].textContent=(j+1)+' · '+f.value);
    sel.selectedIndex=(i+1)%fields.length;
  }else if(a==='quick-rematch'){
    if(data.games.length>=30)throw Error('Ya hay 30 partidas. Exporta y elimina una para continuar.');
    const fresh=E.newGame(uid(),g.mode,g.name,g.players,g.config);
    data.games.unshift(fresh);gameId=fresh.id;data.activeId=gameId;save();go('game');
  }else return false;
  return true;
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||!e.target.closest('#round-form'))return;
  e.preventDefault();const list=Array.from(document.querySelectorAll('#round-form input')),next=list[list.indexOf(e.target)+1];
  if(next){next.focus();next.select()}else e.target.blur();
});


// One category for the entire table, with the original individual sheet still available.
const sevenLabels={wonder:'Maravilla · puntos',civil:'Civiles · puntos',commercial:'Comercio · puntos',guilds:'Gremios · puntos',coins:'Monedas restantes',defeat:'Fichas de derrota',victory1:'Victorias de 1',victory3:'Victorias de 3',victory5:'Victorias de 5',scienceTablet:'Tablillas',scienceGear:'Engranajes',scienceCompass:'Compases',scienceWild:'Símbolos a elección',leaders:'Líderes · puntos',cities:'Ciudades · puntos',debt:'Deudas · puntos',extra:'Otros ajustes'};
function categoryPicker(){
  const g=game(),cached=g.players.find(p=>pendingFor(g,p.id));
  if(cached)return editPlayer(cached.id);
  openDialog('Anotar por categoría',`<div class="categories-list">${Object.entries(sevenLabels).map(([k,v])=>button('column',v,'secondary',`data-k="${k}"`)).join('')}</div>`)
}
function editColumn(k){
  const g=game(),id=g.players[0].id;
  const max=k==='scienceWild'?20:k.startsWith('science')?99:999999,min=k==='extra'?-999999:0;
  editor={id,col:k};
  const body=`<div class="column-count"><span>${g.players.length} participantes</span><strong id="editor-total">${icon('columns')}</strong></div>
    ${g.players.map((p,i)=>`<label class="column-row">${esc(p.name)}<input type="number" inputmode="numeric" required min="${min}" max="${max}" value="${g.stats[p.id][k]}" name="score-${i}"></label>`).join('')}`;
  openDialog(esc(sevenLabels[k]),body,button('close-dialog','Cerrar','secondary')+'<button type="submit" class="btn">Guardar categoría</button>',f=>{
    commit(n=>n.players.forEach((p,i)=>{n.stats[p.id][k]=E.integer(f.get('score-'+i),min,max)}),sevenLabels[k]+' · Guardado');
    dropPending(g.id,id);save();closeDialog();render();
  });
  editor.initial=JSON.stringify(sheetValues());restoreSheet(g,id);
  $('#dialog-form').addEventListener('input',storeSheet);
  sheetInputs().forEach(f=>f.addEventListener('focus',()=>f.select()))
}
function teams(){
  readSetup();
  const names=setup.players.map(p=>p.name);
  const merge=i=>names.length===4&&!names.some(n=>/^Jugador \d+$/.test(n))?
    [names[i],names[i+2]].map(n=>n.slice(0,12)).join(' + '):'Equipo '+(i+1);
  const apply=()=>{
    setup.players=[0,1].map(i=>({id:uid(),name:merge(i),color:i}));render();
  };
  if(names.length===2&&names.every(n=>/^Jugador \d+$/.test(n)))apply();
  else confirmAction('Jugar por parejas','Se crearán dos equipos en esta configuración. Si hay cuatro nombres, se agrupan los asientos 1 y 3 contra 2 y 4. Puedes editar sus nombres antes de empezar.','Crear equipos',apply);
}

if('serviceWorker' in navigator && ['http:','https:'].includes(location.protocol)) navigator.serviceWorker.register('./sw.js').catch(()=>{});
render();
