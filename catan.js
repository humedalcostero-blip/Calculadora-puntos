/* Catán: setup, scoring shortcuts and the shared table. Loaded before app.js. */
'use strict';
const pieceColors = [
  ['Rojo','#c34439'],['Azul','#2870bc'],['Naranja','#e89023'],['Blanco','#b4b8bd'],
  ['Verde','#278453'],['Café','#895335'],['Morado','#8962b4'],['Negro','#41444d']
];
const maps = {shores:'Rumbo a nuevas orillas', islands:'Las cuatro islas', fog:'Las islas de la niebla', desert:'A través del desierto', custom:'Otro escenario'};
function seaName(c,n) {
  return c.seaMap==='islands' && n>4 ? 'Las seis islas' : maps[c.seaMap] || maps.custom;
}
function piece(p) { return pieceColors[p.color]?.[1] || COLORS[p.color]; }
function initCatanSetup(s,previous,template) {
  const c=s.config;
  if (!template) {
    const last=previous?.config.seaMap ? previous.config : null;
    c.seafarers=last?.seafarers ?? true;
    c.citiesKnights=last?.citiesKnights ?? true;
    c.seaMap=last?.seaMap || 'shores';
    c.target=E.suggestedGoal(c) ?? last?.target ?? 14;
  }
  c.seaMap ??= c.seafarers ? 'custom':'shores';
  c.standardStart ??= true;
  s.bench=[];
  if (previous && !template) s.players=E.clone(previous.players);
  if (!previous && !template && s.players.length===3) resizeCatan(s,4);
  const used=new Set();
  for (const p of s.players) {
    if (!pieceColors[p.color] || used.has(p.color)) p.color=pieceColors.findIndex((_,i)=>!used.has(i));
    used.add(p.color);
  }
}
function resizeCatan(s,n) {
  if (n<s.players.length) s.bench.unshift(...s.players.splice(n));
  while(s.players.length<n) {
    let i=s.players.length+1;
    while(s.players.some(p=>p.name.toLowerCase()===('jugador '+i))) i++;
    const p=s.bench.shift() || {id:uid(),name:'Jugador '+i,color:-1};
    if (p.color<0 || s.players.some(q=>q.color===p.color)) p.color=pieceColors.findIndex((_,i)=>!s.players.some(q=>q.color===i));
    s.players.push(p);
  }
}
function catanSetupHTML(s) {
  const c=s.config,n=s.players.length,goal=E.suggestedGoal(c);
  const toggle=(key,label)=>`<label class="ck-option"><input type="checkbox" name="${key}" ${c[key]?'checked':''}>${label}</label>`;
  return `<form id="setup-form" class="ck-setup">
    <div class="section-top"><div><p class="eyebrow">PREPARA LA MESA</p><h1>Catán</h1></div>${button('nav','Cambiar juego','ghost','data-view="home"')}</div>
    <div class="setup-layout">
      <section class="panel">
        <div class="section-top"><h2>Jugadores</h2><span class="badge green">${n>4?'Ampliación 5–6':'Mesa de 3–4'}</span></div>
        <div class="ck-size">${[3,4,5,6].map(i=>`<button type="button" aria-label="${i} jugadores" aria-pressed="${i===n}" data-action="ck-size" data-size="${i}">${i}</button>`).join('')}</div>
        <div class="ck-options">${toggle('seafarers','Navegantes')}${toggle('citiesKnights','Ciudades y Caballeros')}</div>
        <div class="players">${s.players.map((p,i)=>`<div class="player-edit">
          <select aria-label="Color del jugador ${i+1}" data-color-index="${i}" style="border-left:7px solid ${piece(p)}">${pieceColors.map(([name],j)=>`<option value="${j}" ${j===p.color?'selected':''}>${name}</option>`).join('')}</select>
          <input type="text" aria-label="Nombre del jugador ${i+1}" name="name-${p.id}" value="${esc(p.name)}" maxlength="28" required autocomplete="off">
        </div>`).join('')}</div>
        ${n>4?'<p class="hint">Para jugar con 5 o 6, usa las ampliaciones correspondientes del juego base y de las expansiones elegidas.</p>':''}
      </section>
      <section class="panel">
        <h2>Reglas de inicio</h2>

        ${c.seafarers?`<div class="field"><label for="seaMap">Escenario de Navegantes</label><select id="seaMap" name="seaMap">${Object.keys(maps).map(k=>`<option value="${k}" ${c.seaMap===k?'selected':''}>${seaName({seaMap:k},n)}</option>`).join('')}</select></div>`:''}
        <div class="ck-goal"><label for="target">Meta de victoria</label><input id="target" name="target" type="number" min="1" max="999999" inputmode="numeric" required value="${c.target}"><b>PV</b></div>
        <p class="hint">${goal===null?'Indica la meta final acordada para el escenario.':`Sugerencia de ${goal} PV${c.seafarers&&c.citiesKnights?' ('+(goal-2)+' del escenario + 2 de la expansión)':''}. Puedes editarla.`}</p>
        <label class="ck-option"><input type="checkbox" name="standardStart" ${c.standardStart?'checked':''}>Inicio estándar · ${c.citiesKnights?'1 poblado y 1 ciudad':'2 poblados'}</label>
        <p class="hint">Desmarca para comenzar en cero.</p>
        <details ${s.more?'open':''}><summary>Nombre y otras reglas</summary>
          <div class="field"><label for="game-name">Nombre de la partida</label><input id="game-name" name="game-name" maxlength="60" value="${esc(s.name)}"></div>
          ${toggle('harbor','Capitán del puerto')}${toggle('other','Otros puntos de escenario')}
        </details>
      </section>
    </div>
    <p id="setup-error" class="error" role="alert"></p>
    <div class="setup-action"><p>${n} jugadores · ${c.standardStart?(c.citiesKnights?3:2):0} PV iniciales</p><button class="btn" type="submit">Comenzar con ${n} jugadores ${icon('arrow')}</button></div>
  </form>`;
}
function catanSetupChange(el) {
  const s=setup,c=s.config,old=E.suggestedGoal(c);
  const selected=el.name,idx=el.dataset.colorIndex;
  if (idx===undefined && !['seafarers','citiesKnights','seaMap','standardStart'].includes(selected)) return;
  readSetup();
  if (idx!==undefined) {
    const p=s.players[Number(idx)],color=Number(el.value),other=s.players.find(o=>o.color===color);
    if (other) other.color=p.color;
    p.color=color;
  } else if (selected!=='standardStart' && (old===null || old===c.target)) c.target=E.suggestedGoal(c)??c.target;
  render();
  $(idx===undefined?`[name="${selected}"]`:`[data-color-index="${idx}"]`)?.focus({preventScroll:true});
}
function catanHeading(g) {
  const bank=bankView(g);
  return `<div class="bank-heading">
    <button type="button" class="icon-btn bank-home" data-action="nav" data-view="home" aria-label="Volver al inicio">${icon('back')}</button>
    <div><h1>${esc(g.name)}</h1><small>${g.players.length} jug. · ${fmt(g.config.target)} PV</small></div>
    <div class="bank-tabs" role="group" aria-label="Vista de Catán">
      <button type="button" data-action="catan-view" data-view="bank" aria-pressed="${bank}">Banco</button>
      <button type="button" data-action="catan-view" data-view="table" aria-pressed="${!bank}">Mesa</button>
    </div>
    <button class="icon-btn" data-action="game-menu" aria-label="Opciones de partida">${icon('more')}</button>
  </div>
  ${g.config.seafarers?`<p class="ck-map">Navegantes · ${seaName(g.config,g.players.length)}</p>`:''}`;
}
function catanSetupFields(s,f) {
  s.more=$('.ck-setup details').open;
  s.name=s.name||'Catán';
  s.config.standardStart=f.has('standardStart');
  if (f.has('seaMap')) s.config.seaMap=f.get('seaMap');
}
function catanStatus(g,s) {
  const c=g.config;
  return [s.longestRoad?(c.seafarers?'Gran ruta comercial +2':'Gran ruta +2'):'',c.citiesKnights&&s.merchant?'Mercader':'',!c.citiesKnights&&s.largestArmy?'Ejército':'',c.harbor&&s.harborCaptain?'Puerto':'',c.citiesKnights&&s.metropolises?'Metrópolis × '+s.metropolises:'',c.citiesKnights&&s.defender?'Defensor +'+s.defender:''].filter(Boolean).join(' · ');
}
function seaButtons(g,p) {
  const s=g.stats[p.id];
  const points=1+E.islandBonus(g.config);
  const attr=key=>`type="button" data-action="sea-move" data-id="${p.id}" data-key="${key}"`;
  const name=esc(p.name);
  return `<div class="sea-controls">
    <button ${attr('landing')} aria-label="${name}, nueva isla, +${points} PV con poblado" ${s.settlements>=5?'disabled':''}>Nueva isla <b>+${points} PV</b></button>
    <button ${attr('route')} aria-pressed="${s.longestRoad}" aria-label="${name}, gran ruta comercial, 2 PV">Gran ruta comercial${s.longestRoad?' ✓':''}</button>
    <button ${attr('point')} aria-label="${name}, puntos especiales, sumar 1 a ${s.scenario}">Puntos especiales <b>+1</b></button>
  </div>`;
}
function knightButtons(p,s) {
  const states=E.knightStates(s);
  return `<div class="bank-knights">${[0,1,2].map(i=>`<div class="bank-pair">${[0,1].map(slot=>{
    const n=2*i+slot,v=states[n];
    return `<button type="button" data-action="ck-knight" data-id="${p.id}" data-slot="${n}" data-state="${v}" aria-pressed="${v===2}" aria-label="${esc(p.name)}, fuerza ${i+1}, ficha ${slot+1}, ${['disponible','inactivo','activo'][v]}">
      <svg viewBox="0 0 28 30" aria-hidden="true"><path d="M14 2 25 6v8q0 8-11 14Q3 22 3 14V6Z"/></svg><b>${i+1}</b>
    </button>`;
  }).join('')}</div>`).join('')}</div>
  <div class="bank-count"><span>${states.filter(v=>v===2).length} de ${states.filter(Boolean).length} activos</span><span>Fuerza <b>${E.knightStrength(s)}</b></span></div>`;
}
function promotions(g,only,rank) {
  const choices=[];
  for (const p of g.players) {
    if (only && p.id!==only) continue;
    const slots=E.knightStates(g.stats[p.id]);
    for (let i=0;i<4;i++) {
      const from=Math.floor(i/2)+1;
      if (!slots[i] || (rank && rank!==from+1) || !slots.slice(from*2,from*2+2).includes(0)) continue;
      choices.push(button('ck-promote',`${esc(p.name)} · ${from} → ${from+1} · ${slots[i]===2?'Activo':'Inactivo'} · ficha ${i%2+1}`,'secondary wide',`data-id="${p.id}" data-slot="${i}"`));
    }
  }
  openDialog('Ascender caballero',`<p class="hint">Se conserva su estado. Comprueba en el tablero el coste y el requisito de Política para el nivel 3.</p><div class="stack">${choices.join('')||'<p>No hay un caballero disponible para este ascenso. Contrata uno de nivel 1 o revisa las fichas libres.</p>'}</div>`);
}
function knightEditor(stats) {
  return `<details class="editor-section"><summary>Corregir caballeros</summary><p class="hint">En partidas antiguas, identifica aquí las fichas inactivas que ya tenías.</p>${E.knightStates(stats).map((v,i)=>
    `<label class="ck-select">Nivel ${1+Math.floor(i/2)} · ficha ${1+i%2}<select data-knight="${i}">${['Disponible','Inactivo','Activo'].map((name,n)=>`<option value="${n}" ${v===n?'selected':''}>${name}</option>`).join('')}</select></label>`).join('')}</details>`;
}
function ckStep(el) {
  const key=el.dataset.key, delta=Number(el.dataset.delta),input=$('#stat-'+key);
  const value=E.integer(input.value||0,Number(input.min),Number(input.max))+delta;
  if(value<Number(input.min)||value>Number(input.max))return;
  if (key==='cities' && game().mode==='catan' && delta===1 && !$('#raw-counts').checked) {
    const field=$('#stat-settlements'),n=E.integer(field.value,0,9);
    if(!n)throw Error('No tienes un poblado que mejorar. Para anotar una ciudad inicial, selecciona «Corregir cantidades».');
    field.value=n-1;
  }
  input.value=value;
  updateEditorPreview();
}
function tableHTML(g) {
  const c=g.config;
  const rows=g.players.map(p=>{
    const s=g.stats[p.id],total=E.total(g,p.id)-(!c.citiesKnights?s.vpCards:0);
    return {...p,total};
  }).sort((a,b)=>b.total-a.total);
  return `<div class="ck-table">
    ${catanHeading(g)}
    ${c.citiesKnights?bankDefense(g):''}
    <div class="ck-table-title"><b>Clasificación</b>${button('ck-screen',document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa','ghost')}</div>
    <div class="ck-ranking">${rows.map(p=>{
      const s=g.stats[p.id],extra=catanStatus(g,s);
      return `<button type="button" class="ck-line" style="--piece:${piece(p)}" data-action="edit-player" data-id="${p.id}">
        <span class="ck-place">${rows.findIndex(q=>q.total===p.total)+1}</span>
        <span><strong>${esc(p.name)}</strong><small>${s.settlements} pobl. · ${s.cities} ciud.${c.citiesKnights?' · Fuerza '+E.knightStrength(s):''}</small>
        ${c.seafarers?`<small>Puntos especiales · ${s.scenario}</small>`:''}
        ${extra?`<small class="ck-logros">${extra}</small>`:''}</span>
        <span class="ck-pv">${fmt(p.total)}<small>${p.total>=c.target?'Meta':'Faltan '+fmt(c.target-p.total)}</small></span>
      </button>`;
    }).join('')}</div>
    <p class="bank-hint">${c.citiesKnights?'Barco bárbaro · '+(g.barbarianSteps||0)+(g.barbarianSteps===1?' avance.':' avances.'):'Clasificación pública sin cartas de victoria ocultas.'} Toca un jugador para corregir su ficha.</p>
    <p class="bank-hint">Usa Banco para registrar movimientos y finalizar.</p>
  </div>`;
}
function catanAction(action,el) {
  const g=game(),{id,key,slot,size}=el.dataset;
  if (action==='ck-size') {
    readSetup(); resizeCatan(setup,Number(size)); render();
    $(`[data-size="${size}"]`).focus({preventScroll:true});
    return;
  }
  if (g?.mode!=='catan'||g.finished) return;
  if (action==='ck-screen') {
    const root=document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
    else if (root.requestFullscreen) root.requestFullscreen().catch(()=>toast('Pantalla completa no disponible en este navegador.'));
    else toast('Pantalla completa no disponible en este navegador.');
    return;
  }
  if (!bankView(g))return;
  const p=g.players.find(p=>p.id===id),s=g.stats[id];
  if (action==='ck-filter') {
    bankFilters.set(g.id,el.dataset.filter);
    render();
    window.scrollTo({top:0});
    $('.ck-filter [aria-pressed=true]').focus({preventScroll:true});
  } else if (action==='sea-move') {
    const bonus=E.islandBonus(g.config);
    const message={
      point:`Puntos especiales · ${s.scenario+1}`,
      route:s.longestRoad?'Gran ruta retirada · −2 PV':'Gran ruta comercial · +2 PV',
      landing:`Nueva isla · +${1+bonus} PV`
    }[key];
    const move=()=>commit(n=>E.seaMove(n,id,key),p.name+' · '+message);
    if (key==='landing') {
      const detail=bonus
        ? 'Incluye el poblado y 2 puntos especiales. Confirma que corresponde la bonificación.'
        : 'Se anotará solo el poblado. Añade cualquier bonificación con «Puntos especiales».';
      confirmAction('Nueva isla',`¿Registrar el primer poblado de ${esc(p.name)} en esta isla o zona? ${detail}`,`Anotar +${1+bonus} PV`,move);
    } else move();
  } else if (action==='ck-promotions') promotions(g);
  else if (action==='ck-promote' || action==='ck-knight') {
    const i=Number(slot),v=E.knightStates(s)[i],up=action==='ck-promote';
    if (!up && !v && i>=2) return promotions(g,id,1+Math.floor(i/2));
    commit(n=>E.moveKnight(n,id,i,up),p.name+' · '+(up?'Ascenso':!v?'Caballero contratado':v===1?'Caballero activo':'Caballero inactivo'));
    if(up)closeDialog();
  } else if(action==='ck-advance' && g.config.citiesKnights) {
    commit(n=>{n.barbarianSteps=(n.barbarianSteps||0)+1;},'Barco bárbaro · Avanza una casilla');
  }
}
document.addEventListener('fullscreenchange',()=>{
  const b=document.querySelector('[data-action="ck-screen"]');
  if (b) b.textContent=document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa';
});

const bankFilters=new Map();
function bankMode(g) {
  return bankFilters.get(g.id) || (g.players.length>=5?'build':'all');
}
function bankFilterBar(g) {
  const options=[['all','Todo'],['build','Construir']];
  if(g.config.citiesKnights)options.push(['knights','Caballeros']);
  if(g.config.seafarers)options.push(['sea','Navegantes']);
  if(options.length===2)return '';
  return `<div class="ck-filter" role="group" aria-label="Controles del banco">${options.map(([key,label])=>
    `<button type="button" data-action="ck-filter" data-filter="${key}" aria-pressed="${bankMode(g)===key}">${label}</button>`).join('')}</div>`;
}
