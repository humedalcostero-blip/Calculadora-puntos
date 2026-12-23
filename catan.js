/* Catán: setup, scoring shortcuts and the shared table. Loaded before app.js. */
'use strict';
const pieceColors = [
  ['Rojo','#c34439'],['Azul','#2870bc'],['Naranja','#e89023'],['Blanco','#b4b8bd'],
  ['Verde','#278453'],['Café','#895335'],['Morado','#8962b4'],['Negro','#41444d']
];
const maps = {shores:'Rumbo a nuevas orillas', islands:'Las cuatro islas', fog:'Las islas de la niebla', desert:'A través del desierto', world:'Nuevo mundo', custom:'Otro escenario'};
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
    c.tradeMap=last?.tradeMap||'';
    if(c.tradeMap==='cargo' && last.cargoCards!==undefined)c.cargoCards=last.cargoCards;
    if(c.tradeMap==='fishing')c.bootDelta=last.bootDelta??1;
    c.harbor=last?.harbor ?? false;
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
        ${tradeSetup(c,n)}
        ${playerPicker()}<div class="players">${s.players.map((p,i)=>`<div class="player-edit">
          <select aria-label="Color del jugador ${i+1}" data-color-index="${i}" style="border-left:7px solid ${piece(p)}">${pieceColors.map(([name],j)=>`<option value="${j}" ${j===p.color?'selected':''}>${name}</option>`).join('')}</select>
          <input type="text" aria-label="Nombre del jugador ${i+1}" name="name-${p.id}" value="${esc(p.name)}" maxlength="28" required autocomplete="off">
        </div>`).join('')}</div>
        ${n>4?'<p class="hint">Para jugar con 5 o 6, usa las ampliaciones correspondientes del juego base y de las expansiones elegidas.</p>':''}
      </section>
      <section class="panel">
        <h2>Reglas de inicio</h2>

        ${c.seafarers?`<div class="field"><label for="seaMap">Escenario de Navegantes</label><select id="seaMap" name="seaMap">${Object.keys(maps).map(k=>`<option value="${k}" ${c.seaMap===k?'selected':''}>${seaName({seaMap:k},n)}</option>`).join('')}</select></div>`:''}
        ${E.tradeConflict(c)?'<p class="error">El mapa no admite este escenario. Cambia de mapa o desmarca Navegantes.</p>':c.tradeMap&&c.seafarers&&(c.citiesKnights||n>4||c.seaMap==='custom'||(c.tradeMap==='rivers'&&['islands','world'].includes(c.seaMap)))?'<p class="hint">Combinación personalizada. Comprueba el mapa y la meta con tu mesa.</p>':''}
        <div class="ck-goal"><label for="target">Meta de victoria</label><input id="target" name="target" type="number" min="1" max="999999" inputmode="numeric" required value="${c.target||''}"><b>PV</b></div>
        <p class="hint">${goal===null?'Indica la meta final acordada para el escenario.':`Sugerencia de ${goal} PV${c.seafarers&&c.citiesKnights?' ('+(goal-2-Number(c.harbor))+' del escenario + 2 de la expansión)':''}${c.harbor?' · Incluye 1 PV por Capitán del puerto':''}. Puedes editarla.`}</p>
        <label class="ck-option"><input type="checkbox" name="standardStart" ${c.standardStart?'checked':''}>Inicio estándar · ${E.startCity(c)?'1 poblado y 1 ciudad':'2 poblados'}</label>
        <p class="hint">Desmarca para comenzar en cero.</p>
        <details ${s.more?'open':''}><summary>Nombre y otras reglas</summary>
          <div class="field"><label for="game-name">Nombre de la partida</label><input id="game-name" name="game-name" maxlength="60" value="${esc(s.name)}"></div>
          ${c.tradeMap==='cargo'&&!c.citiesKnights?`<div class="field"><label for="cargoCards">Cartas de victoria en el mazo de carromatos</label><input name="cargoCards" id="cargoCards" type="number" inputmode="numeric" min="0" max="15" placeholder="${n>4?5:3}" value="${c.cargoCards??''}"><small>El límite inicial es ${n>4?5:3}. Puedes ajustarlo según tu edición.</small></div>`:''}
          ${toggle('harbor','Capitán del puerto')}${toggle('other','Otros puntos de escenario')}
        </details>
      </section>
    </div>
    <p id="setup-error" class="error" role="alert"></p>
    <div class="setup-action"><p>${n} jugadores · ${c.standardStart?(E.startCity(c)?3:2):0} ${c.tradeMap==='rivers'?'PV en edificios':'PV iniciales'}</p><button class="btn" type="submit">Comenzar con ${n} jugadores ${icon('arrow')}</button></div>
  </form>`;
}
function catanSetupChange(el) {
  const s=setup,c=s.config,old=E.suggestedGoal(c);
  const selected=el.name,idx=el.dataset.colorIndex;
  if (idx===undefined && !['seafarers','citiesKnights','seaMap','traders','tradeMap','bootDelta','standardStart','harbor'].includes(selected)) return;
  readSetup();
  if (idx!==undefined) {
    const p=s.players[Number(idx)],color=Number(el.value),other=s.players.find(o=>o.color===color);
    if (other) other.color=p.color;
    p.color=color;
  } else if(!['standardStart','bootDelta'].includes(selected)) {
    if(c.tradeMap==='fishing' && ['citiesKnights','tradeMap','seafarers'].includes(selected))c.bootDelta=c.citiesKnights&&!c.seafarers?-1:1;
    if(old===null || old===c.target || !c.target || ['traders','tradeMap'].includes(selected)){
      const goal=E.suggestedGoal(c);
      c.target=goal??(c.tradeMap && c.seafarers && c.citiesKnights ? 0 : c.target);
    }
  }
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
  ${g.config.tradeMap||g.config.seafarers?`<p class="ck-map">${[E.tradeMaps[g.config.tradeMap]?.name,g.config.seafarers?(g.config.tradeMap?'':'Navegantes · ')+seaName(g.config,g.players.length):''].filter(Boolean).join(' · ')}</p>`:''}`;
}
function catanSetupFields(s,f) {
  s.more=$('.ck-setup details').open;
  s.name=s.name||'Catán';
  s.config.tradeMap=f.has('traders')?(f.get('tradeMap')||'cargo'):'';
  if(s.config.tradeMap==='cargo'&&f.get('cargoCards'))s.config.cargoCards=E.integer(f.get('cargoCards'),0,15);
  else delete s.config.cargoCards;
  if(s.config.tradeMap==='fishing')s.config.bootDelta=Number(f.get('bootDelta')||1);
  else delete s.config.bootDelta;
  s.config.standardStart=f.has('standardStart');
  if (f.has('seaMap')) s.config.seaMap=f.get('seaMap');
}
function catanStatus(g,s) {
  const c=g.config;
  return [tradeSummary(g,s),s.longestRoad?(c.seafarers?'Gran ruta comercial +2':'Gran ruta +2'):'',c.citiesKnights&&s.merchant?'Mercader +1':'',
    c.citiesKnights&&s.vpCards?(s.progress?Object.keys(s.progress).map(k=>E.progressNames[k]+' +1').join(' · '):'Cartas +'+s.vpCards):'',!c.citiesKnights&&s.largestArmy?'Ejército +2':'',c.harbor&&s.harborCaptain?'Puerto +2':'',c.citiesKnights&&s.metropolises?(s.metro?Object.keys(s.metro).map(k=>E.metroNames[k]+' +2').join(' · '):'Metrópolis × '+s.metropolises):'',c.citiesKnights&&s.defender?'Defensor +'+s.defender:''].filter(Boolean).join(' · ');
}
function seaButtons(g,p) {
  const s=g.stats[p.id];
  const points=1+E.islandBonus(g.config);
  const attr=key=>`type="button" data-action="sea-move" data-id="${p.id}" data-key="${key}"`;
  const name=esc(p.name);
  return `<div class="sea-controls">
    <button ${attr('landing')} aria-label="${name}, nueva isla, +${points} PV con poblado" ${s.settlements>=5?'disabled':''}>Nueva isla <b>+${points} PV</b></button>
    ${g.config.tradeMap==='cargo'?'':`<button ${attr('route')} aria-pressed="${s.longestRoad}" aria-label="${name}, gran ruta comercial, 2 PV">Gran ruta comercial${s.longestRoad?' ✓':''}</button>`}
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
function promotions(g,only,destination) {
  const rank=destination===undefined?null:1+Math.floor(destination/2);
  const target=rank?' data-destination="'+destination+'"':'';
  const choices=[];
  for (const p of g.players) {
    if (only && p.id!==only) continue;
    const slots=E.knightStates(g.stats[p.id]);
    for (let i=0;i<4;i++) {
      const from=Math.floor(i/2)+1;
      if (!slots[i] || (rank && rank!==from+1) || !slots.slice(from*2,from*2+2).includes(0)) continue;
      choices.push(button('ck-promote',`${esc(p.name)} · ${from} → ${from+1} · ${slots[i]===2?'Activo':'Inactivo'} · ficha ${i%2+1}${from===2?' · Confirmo Política 3+':''}`,'secondary wide',`data-id="${p.id}" data-slot="${i}"${target}`));
    }
  }
  openDialog('Ascender caballero',`<p class="hint">Se conserva su estado. Solo un ascenso por caballero y turno. Para pasar de 2 a 3 necesitas Política de nivel 3 o superior.</p><div class="stack">${choices.join('')||'<p>No hay un caballero disponible para este ascenso. Contrata uno de nivel 1 o revisa las fichas libres.</p>'}</div>`);
}
function knightEditor(stats) {
  return `<details class="editor-section"><summary>Corregir caballeros</summary><p class="hint">En partidas antiguas, identifica aquí las fichas inactivas que ya tenías.</p>${E.knightStates(stats).map((v,i)=>
    `<label class="ck-select">Nivel ${1+Math.floor(i/2)} · ficha ${1+i%2}<select data-knight="${i}">${['Disponible','Inactivo','Activo'].map((name,n)=>`<option value="${n}" ${v===n?'selected':''}>${name}</option>`).join('')}</select></label>`).join('')}</details>`;
}
function ckStep(el) {
  const key=el.dataset.key, delta=Number(el.dataset.delta),input=$('#stat-'+key);
  const value=E.integer(input.value||0,Number(input.min),Number(input.max))+delta;
  if(value<Number(input.min)||value>Number(input.max))return;
  if (key==='cities' && game().mode==='catan' && !$('#raw-counts').checked) {
    const field=$('#stat-settlements'),n=E.integer(field.value,0,9);
    if(delta===1&&!n)throw Error('No tienes un poblado que mejorar. Para anotar una ciudad inicial, selecciona «Corregir cantidades».');
    if(delta===-1&&n>=5)throw Error('Usa «Corregir cantidades» si no corresponde devolver un poblado.');
    field.value=n-delta;
  }
  input.value=value;
  updateEditorPreview();
}
function tableHTML(g) {
  const c=g.config;
  const rows=g.players.map(p=>{
    const s=g.stats[p.id],total=E.visibleTotal(g,p.id);
    return {...p,total};
  }).sort((a,b)=>b.total-a.total);
  return `<div class="ck-table">
    ${catanHeading(g)}${draftBanner(g)}
    ${E.hasFleet(c)?bankDefense(g):''}
    <div class="ck-table-title"><b>Clasificación</b>${button('ck-screen',document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa','ghost')}</div>
    <div class="ck-ranking">${rows.map(p=>{
      const s=g.stats[p.id],extra=catanStatus(g,s),goal=E.goalFor(g,p.id);
      return `<button type="button" class="ck-line" style="--piece:${piece(p)}" data-action="edit-player" data-id="${p.id}">
        <span class="ck-place">${rows.findIndex(q=>q.total===p.total)+1}</span>
        <span><strong>${esc(p.name)}</strong><small>${s.settlements} pobl. · ${s.cities} ciud.${c.citiesKnights?' · Fuerza '+E.knightStrength(s):''}</small>
        ${c.seafarers&&s.scenario?`<small>Puntos especiales · ${s.scenario}</small>`:''}
        ${extra?`<small class="ck-logros">${extra}</small>`:''}</span>
        <span class="ck-pv">${fmt(p.total)}<small>${p.total>=goal?'Meta':'Faltan '+fmt(goal-p.total)}</small></span>
      </button>`;
    }).join('')}</div>
    <p class="bank-hint">${c.citiesKnights&&!E.hasFleet(c)?'Combate en la costa.':c.citiesKnights?'Barco bárbaro · '+Math.min(E.voyage,g.barbarianSteps||0)+'/'+E.voyage+'.':'Clasificación pública sin cartas de victoria ocultas.'} Toca un jugador para corregir su ficha.</p>
    <p class="bank-hint">Usa Banco para registrar movimientos y finalizar.</p>
  </div>`;
}
function catanAction(action,el) {
  const g=game(),{id,key,slot,size}=el.dataset;
  if(action==='ck-trade-only'){
    readSetup();
    const c=setup.config;
    c.seafarers=c.citiesKnights=c.harbor=c.other=false;
    if(c.tradeMap==='fishing')c.bootDelta=1;
    c.target=E.suggestedGoal(c); render();return;
  }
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
  if(action==='ck-road')return roadDialog(g,Number(slot));
  if(action==='ck-road-info')return roadHelp(g);
  if(action==='ck-trade'&&key==='toll')return tollDialog(g,p);
  if(action==='ck-trade')return commit(n=>E.tradeMove(n,id,key),p.name+' · '+tradeNotice(g,s,key));
  if (action==='ck-retire')return chooseRetirement(g);
  if (action==='ck-retire-slot')return confirmRetirement(g,p,Number(slot));
  if (action==='ck-filter') {
    bankFilters.set(g.id,el.dataset.filter);
    render();
    window.scrollTo({top:0,behavior:'instant'});
    $('.ck-filter [aria-pressed=true]').focus({preventScroll:true});
  } else if (action==='ck-award') awardAction(g,p,key);
  else if (action==='ck-take') {
    commit(n=>E.metropolis(n,id,key),p.name+' · Metrópolis de '+E.metroNames[key]);
    closeDialog();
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
        ? `Incluye el poblado y ${bonus===1?'1 punto especial':'2 puntos especiales'}. Confirma que es una zona nueva para este jugador.`
        : 'Se anotará solo el poblado. Añade cualquier bonificación con «Puntos especiales».';
      confirmAction('Nueva isla',`¿Registrar el primer poblado de ${esc(p.name)} en esta isla o zona? ${detail}`,`Anotar +${1+bonus} PV`,move);
    } else move();
  } else if (action==='ck-promotions') promotions(g);
  else if (action==='ck-promote' || action==='ck-knight') {
    const i=Number(slot),v=E.knightStates(s)[i],up=action==='ck-promote';
    if (!up && !v && i>=2) return promotions(g,id,i);
    commit(n=>E.moveKnight(n,id,i,up,el.dataset.destination),p.name+' · '+(up?'Ascenso':!v?'Caballero contratado':v===1?'Caballero activo':'Caballero inactivo'));
    if(up)closeDialog();
  } else if(action==='ck-back-step' && g.config.citiesKnights && g.barbarianSteps>=E.voyage) {
    commit(n=>{n.barbarianSteps=E.voyage-1;},'Se corrigió la posición del barco.');
  } else if(action==='ck-advance' && g.config.citiesKnights) {
    commit(E.advanceBarbarians);
    if (game().barbarianSteps===E.voyage) resolveAttack();
  }
}
document.addEventListener('fullscreenchange',()=>{
  const b=document.querySelector('[data-action="ck-screen"]');
  if (b) b.textContent=document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa';
});

const bankFilters=new Map();
function bankMode(g) {
  return bankFilters.get(g.id) || 'build';
}
function bankFilterBar(g) {
  const t=E.tradeMaps[g.config.tradeMap];
  const options=[['build',t?'Obras':'Construir']];
  if(g.config.citiesKnights)options.push(['knights',t&&g.config.seafarers?'Caball.':'Caballeros']);
  if(g.config.seafarers)options.push(['sea',t?'Islas':'Navegantes']);
  if(t)options.push(['trade',t.tab]);
  options.push(['awards','Logros'],['all','Todo']);
  return `<div class="ck-filter" role="group" aria-label="Controles del banco">${options.map(([key,label])=>
    `<button type="button" data-action="ck-filter" data-filter="${key}" aria-pressed="${bankMode(g)===key}">${label}</button>`).join('')}</div>`;
}

// Fast scoring stays separate from scenario bonuses, even with both expansions.
function awardButtons(g,p) {
  const s=g.stats[p.id], c=g.config;
  const act=(key,label,detail,held=false,disabled=false)=>`<button type="button" data-action="ck-award" data-id="${p.id}" data-key="${key}" aria-label="${esc(p.name)}, ${label}, ${detail}" ${held?'class="held"':''} ${disabled?'disabled':''}><span>${label}</span><b>${held?'✓ ':''}${detail}</b></button>`;
  const tile=(key,name,value)=>act(key,name,'+'+value+' PV',s[key]);
  const full=E.cardCount(g)>=E.cardLimit(g);
  const progress=Object.entries(E.progressNames).map(([key,name])=>{
    const owner=E.namedOwner(g,'progress',key);
    return act(key,name,'+1 PV',owner?.id===p.id,!!owner||full);
  }).join('');
  return `<div class="ck-awards">
    ${c.citiesKnights?progress+tile('merchant','Mercader',1)+act('metro','Metrópolis',s.metropolises?2*s.metropolises+' PV':'+2 PV',s.metropolises>0)
      :c.tradeMap==='invasion'?'':act('vpCards','Carta oculta','+1 PV',false,full)+(E.countsKnights(c)
        ?act('playedKnights','+ Caballero',(s.playedKnights??(s.largestArmy?'?':0))+(s.playedKnights===1?' jugado':' jugados')+(s.largestArmy?' · +2 PV':''),s.largestArmy)
        :tile('largestArmy','Ejército',2))}
    ${!c.seafarers&&c.tradeMap!=='cargo'?tile('longestRoad','Gran ruta',2):''}
    ${c.harbor?tile('harborCaptain','Capitán',2):''}
  </div>`;
}
function awardAction(g,p,key) {
  const id=p.id,s=g.stats[id];
  if(key==='playedKnights'){
    const old=E.oldArmy(g);
    if(old)return legacyArmyDialog(old);
    const before=g.players.find(x=>g.stats[x.id].largestArmy);
    const next=E.clone(g);E.playKnightCard(next,id);
    const took=next.stats[id].largestArmy&&before?.id!==id;
    return commit(n=>E.playKnightCard(n,id),p.name+' · Caballero '+next.stats[id].playedKnights+(took?' · Mayor ejército +2 PV':''));
  }
  if (key==='metro') {
    const unknown=g.players.find(x=>g.stats[x.id].metropolises && !g.stats[x.id].metro);
    if (unknown) return toast('Identifica las metrópolis de '+unknown.name+' en su ficha antes de asignar otra.');
    const rows=Object.entries(E.metroNames).map(([type,name])=>{
      const owner=E.namedOwner(g,'metro',type);
      const locked=owner && g.stats[owner.id].metro[type]===5;
      const same=owner?.id===id;
      const label=locked?'Nivel 5 · asegurada':!owner?'Nivel 4 · +2 PV':same?'Asegurar en nivel 5':'Tomar en nivel 5 · +2 PV';
      return `<button type="button" class="ck-metropolis" data-action="ck-take" data-key="${type}" data-id="${id}" ${locked||(!same&&s.metropolises>=s.cities)?'disabled':''}><strong>${name} · ${owner?esc(owner.name):'Libre'}</strong><small>${label}</small></button>`;
    }).join('');
    return openDialog('Metrópolis · '+esc(p.name),`<p class="hint">Confirma en el tablero quién llegó primero al nivel indicado. Al tomar una metrópolis, sus 2 PV pasan al nuevo dueño.</p><div class="stack">${rows}</div><p class="hint">${s.cities<=s.metropolises?'Necesitas una ciudad libre para recibir otra metrópolis. ':''}Para corregir un nivel, abre la ficha.</p>`);
  }
  if (key==='vpCards'||Object.hasOwn(E.progressNames,key)) {
    const unknown=g.config.citiesKnights && g.players.find(x=>g.stats[x.id].vpCards && !g.stats[x.id].progress);
    if(unknown) return toast('Identifica la carta de '+unknown.name+' en su ficha antes de anotar otra.');
    return commit(n=>E.addCard(n,id,key),p.name+' · '+(E.progressNames[key]||'Carta oculta')+' +1 PV');
  }
  const names={merchant:'Mercader',largestArmy:'Mayor ejército',longestRoad:'Gran ruta',harborCaptain:'Capitán del puerto'};
  commit(n=>E.claim(n,id,key),p.name+' · '+names[key]+(s[key]?' retirado':' asignado'));
}
function namedFields(s) {
  const oldCard=!s.progress && s.vpCards;
  const oldMetro=!s.metro && s.metropolises;
  return `<section class="editor-section">
    <h3>Cartas de victoria</h3>
    ${oldCard?`<p class="hint">Tienes ${s.vpCards} PV anteriores. Identifica cada carta para conservarlos o elige «Corregir» para quitar esos puntos.</p><label class="ck-option"><input type="checkbox" id="clear-progress">Corregir cartas anteriores</label>`:''}
    ${Object.entries(E.progressNames).map(([key,label])=>`<label class="ck-option"><input type="checkbox" data-progress="${key}" ${s.progress?.[key]?'checked':''}>${label} · +1 PV</label>`).join('')}
    <h3>Metrópolis</h3>
    ${oldMetro?`<p class="hint">Metrópolis anteriores · ${s.metropolises}. Indica sus áreas y niveles o elige «Corregir» para quitar esos puntos.</p><label class="ck-option"><input type="checkbox" id="clear-metro">Corregir metrópolis anteriores</label>`:''}
    ${Object.entries(E.metroNames).map(([key,label])=>`<label class="ck-select">${label}<select data-metro="${key}">${[0,4,5].map(v=>`<option value="${v}" ${v===(s.metro?.[key]||0)?'selected':''}>${v?'Nivel '+v:'Sin metrópolis'}</option>`).join('')}</select></label>`).join('')}
  </section>`;
}
function readNamedFields(s) {
  for (const [field,count] of [['progress','vpCards'],['metro','metropolises']]) {
    const values={};
    document.querySelectorAll('[data-'+field+']').forEach(el=>{
      const value=field==='metro'?Number(el.value):el.checked;
      if (value) values[el.dataset[field]]=value;
    });
    const size=Object.keys(values).length;
    if (!s[field] && s[count] && !$('#clear-'+field)?.checked) {
      if (!size) continue;
      if (size!==s[count]) throw Error('Identifica todas las piezas o marca «Corregir» para cambiar la cantidad anterior.');
    }
    s[field]=values;
    s[count]=size;
  }
}
function fleetControl(g) {
  const n=Math.min(g.barbarianSteps||0,E.voyage), due=n===E.voyage;
  const marks=Array.from({length:E.voyage},(_,i)=>`<i class="${i<n?'done':''}"></i>`).join('');
  const label=due?'Ataque pendiente':'Barco bárbaro +1';
  return `<button type="button" class="ck-fleet" data-action="${due?'resolve-attack':'ck-advance'}" aria-label="${label}, ${n} de ${E.voyage}">
    <span>${label}</span><span class="ck-track" aria-hidden="true">${marks}</span><b>${n}/${E.voyage}</b>
  </button>`;
}

// The reserve is separate from the ordinary activation toggle.
function chooseRetirement(g){
  const rows=g.players.map(p=>{
    const states=E.knightStates(g.stats[p.id]);
    if(!states.some(Boolean))return '';
    return `<section class="ret-row" style="--piece:${piece(p)}">
      <b>${esc(p.name)}</b><div class="ret-slots">
      ${states.map((v,i)=>{
        const rank=1+Math.floor(i/2),label=['en reserva','inactivo','activo'][v];
        return `<button type="button" data-action="ck-retire-slot" data-id="${p.id}" data-slot="${i}" data-state="${v}" ${v?'':'disabled'}
          aria-label="${esc(p.name)}, nivel ${rank}, ficha ${i%2+1}, ${label}">${rank}<small>${['—','Inact.','Activo'][v]}</small></button>`
      }).join('')}</div></section>`
  }).join('');
  openDialog('Retirar caballero',rows?
    `<p class="hint">Toca la ficha que vuelve a la reserva.</p>${rows}`:
    '<p>No hay caballeros en el tablero. Todas las fichas están en reserva.</p>',rows?'':button('close-dialog','Cerrar','secondary wide'));
  if(rows)$('#dialog').classList.add('ret-picker');
}
function confirmRetirement(g,p,i){
  const state=E.knightStates(g.stats[p.id])[i],rank=Math.floor(i/2)+1;
  if(!state)throw Error('Esa ficha ya está en la reserva.');
  const actions=[{name:'Intriga o atacante ya desactivado',other:null,slot:null}];
  const recipients=[{name:'Sin reemplazo',other:null,slot:null}];
  for(const q of g.players){
    if(q.id===p.id)continue;
    const pieces=E.knightStates(g.stats[q.id]);
    const free=pieces.slice(2*rank-2,2*rank).includes(0);
    recipients.push({name:q.name+(free?'':' · sin ficha libre'),other:q.id,slot:null,disabled:!free});
    pieces.forEach((v,j)=>{
      const power=1+Math.floor(j/2);
      if(v===2 && power>rank)
        actions.push({name:`${q.name} · nivel ${power} · ficha ${j%2+1}`,other:q.id,slot:j});
    });
  }
  const active=state===2?'activo':'inactivo',before=E.defense(g).strength;
  const title=`${p.name} · nivel ${rank} · ficha ${i%2+1}`;
  const body=`<div class="ret-selected" style="--piece:${piece(p)}"><strong>${esc(p.name)}</strong><br>Nivel ${rank} · ficha ${i%2+1} · ${active}</div>
    <div class="ret-types"><button type="button" data-reason="displaced" aria-pressed="true">Sin espacio</button><button type="button" data-reason="deserter" aria-pressed="false">Desertor</button></div>
    <p id="ret-help" class="hint"></p>
    <label id="ret-target"><span></span><select id="ret-person" name="person"></select></label>
    <div class="ret-impact" aria-live="polite"></div>`;
  let reason='displaced',options=actions;
  function selection(){
    const item=options[Number($('#ret-person').value)];
    if(!item||item.disabled)throw Error('Selecciona una opción disponible.');
    return item;
  }
  function run(n,who){
    if(E.knightStates(n.stats[p.id])[i]!==state)throw Error('La ficha cambió. Vuelve a seleccionarla.');
    return E.retireKnight(n,p.id,i,reason,who.other,who.slot);
  }
  function preview(){
    const who=selection(),copy=E.clone(g);
    const {destination}=run(copy,who);
    const after=E.defense(copy).strength;
    const extra=who.other===null?'':reason==='deserter'?
      ` ${who.name} coloca su ficha ${destination%2+1} de nivel ${rank} en estado ${active}.`:
      ' El atacante queda inactivo.';
    $('.ret-impact').textContent=`Defensa ${before} → ${after}. La ficha vuelve a la reserva.${extra}`;
  }
  function choose(value){
    reason=value;
    const deserter=value==='deserter';
    options=deserter?recipients:actions;
    document.querySelectorAll('#dialog [data-reason]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.reason===value)));
    $('#ret-help').textContent=deserter?
      'El jugador afectado elige qué caballero retira. Si quien jugó la carta puede colocar uno del mismo nivel, selecciónalo abajo.':
      'Retira esta ficha solo si no hay una encrucijada válida para reubicarla. Si hay espacio, cancela y conserva su estado.';
    $('#ret-target').hidden=options.length===1;
    $('#ret-target span').textContent=deserter?'¿Quién coloca el reemplazo?':'Atacante que debes desactivar';
    $('#ret-person').innerHTML=options.map((o,j)=>`<option value="${j}" ${o.disabled?'disabled':''}>${esc(o.name)}</option>`).join('');
    preview();
  }
  openDialog('Retirar caballero',body,button('close-dialog','Cancelar','secondary')+'<button type="submit" class="btn ret-confirm">Retirar</button>',()=>{
    const who=selection();
    const detail=reason==='deserter'?'Desertor'+(who.other?' → '+who.name:' sin reemplazo'):
      'Sin espacio'+(who.other?' · Atacante inactivo · '+who.name:'');
    commit(n=>run(n,who),title+' · Retirado ('+active+') · '+detail);
    closeDialog();
  });
  $('#ret-person').onchange=preview;
  document.querySelectorAll('#dialog [data-reason]').forEach(b=>b.onclick=()=>choose(b.dataset.reason));
  choose('displaced');
}

// Traders & Barbarians. The setup, bank and public view use the same scenario.
function tradeHint(c){
  return ({
    cargo:'Cada entrega suma 1 PV y el oro del carromato. La cuarta mejora da 1 PV. No hay Gran ruta.',
    rivers:'Registra el oro inicial. El más rico en solitario gana 1 PV. Quienes tengan menos oro pierden 2 PV, incluso si todos empatan.',
    fishing:'Pasa la bota a quien tenga iguales o más PV visibles. Los pescados se mantienen en secreto.',
    caravan:'Suma 1 PV por edificio entre dos tramos de caravana. Al mejorarlo a ciudad, conserva ese punto.',
    invasion:'Cada '+(c.citiesKnights?3:2)+' prisioneros dan 1 PV. Los edificios ocupados dejan de puntuar hasta liberarlos.'+(c.citiesKnights?' No se usa el barco bárbaro.':'')
  })[c.tradeMap]||'';
}
function tradeSetup(c,n){
  return `<div class="trade-setup">
    <label class="ck-option"><input type="checkbox" name="traders" ${c.tradeMap?'checked':''}>Mercaderes y Bárbaros <small>${n>4?'5–6':'3–4'}</small></label>
    ${c.tradeMap?`<div class="trade-select">
      <label for="tradeMap">Escenario de Mercaderes y Bárbaros</label>
      <select id="tradeMap" name="tradeMap">${Object.entries(E.tradeMaps).map(([k,t])=>`<option value="${k}" ${c.tradeMap===k?'selected':''}>${k==='cargo'?'Mercaderes y Bárbaros · Carromatos':t.name}</option>`).join('')}</select>
      <p class="hint">${tradeHint(c)}</p>
      ${c.citiesKnights&&c.seafarers?'<p class="hint"><b>Tres expansiones.</b> Indica la meta en Reglas de inicio.</p>':''}
      ${c.tradeMap==='fishing'?`<label for="bootDelta">Meta de quien lleva la bota</label><select name="bootDelta" id="bootDelta"><option value="1">1 PV más</option>${c.citiesKnights?`<option value="-1" ${c.bootDelta===-1?'selected':''}>1 PV menos · combinación con C. y C.</option>`:''}</select>`:''}
      ${c.citiesKnights||c.seafarers?button('ck-trade-only','Jugar solo con esta expansión','ghost wide'):''}
      ${n>4?'<p class="hint">Turnos por parejas. Ajusta el primer asiento en las opciones de la partida.</p>':''}
    </div>`:''}</div>`;
}
function tradeSummary(g,s){
  const c=g.config;
  switch(c.tradeMap){
    case 'cargo':return wagonLine(s)+' · '+s.deliveries+(s.deliveries===1?' entrega':' entregas')+(s.playedKnights?' · '+s.playedKnights+' cab. jugados':'');
    case 'rivers':return s.gold+' oro · '+s.bridges+(s.bridges===1?' puente':' puentes')+({1:' · Rico +1','-2':' · Pobre −2'}[E.wealth(g,s)]||'');
    case 'fishing':return s.boot?'Bota vieja · Meta de '+(c.target+c.bootDelta)+' PV':'';
    case 'caravan':return s.linked?'Caravana +'+s.linked+' PV':'';
    case 'invasion':return s.prisoners+' prisioneros · '+s.lostTowns+' pobl. y '+s.lostCities+' ciud. ocupados';
    default:return '';
  }
}
function tradeButtons(g,p){
  const s=g.stats[p.id],c=g.config,k=c.tradeMap;
  const b=(key,label,detail,disabled=false,held=false)=>`<button type="button" data-action="ck-trade" data-id="${p.id}" data-key="${key}" aria-label="${esc(p.name)}, ${label}, ${detail}" ${disabled?'disabled':''} ${held?'class="held"':''}><span>${label}</span><b>${detail}</b></button>`;
  const gold=()=>b('spend','−1 oro','Gastar',!s.gold)+b('earn','+1 oro','Cobrar');
  let html='';
  if(k==='cargo')html=b('deliver','Entrega'+(s.deliveries?' · '+s.deliveries:''),'+1 PV · +'+E.wagonInfo(s).income+' oro')+
    b('upgrade','Mejora',s.wagon===4?'+1 PV ✓':s.wagon+'/4',s.wagon===4)+
    b('toll','Peaje','Pagar',!s.gold)+b('spend','−1','Oro',!s.gold)+b('earn','+1','Oro');
  if(k==='rivers')html=b('bridge','+ Puente',s.bridges+'/3 · +3 oro',s.bridges===3)+gold();
  if(k==='fishing'){
    const owner=g.players.find(x=>g.stats[x.id].boot);
    const invalid=owner && E.visibleTotal(g,p.id)<E.visibleTotal(g,owner.id);
    html=b('boot',s.boot?'Quitar bota':owner?'Pasar la bota':'Dar la bota',invalid?'Faltan PV visibles':'Meta actual · '+E.goalFor(g,p.id)+' PV',invalid,s.boot);
  }
  if(k==='caravan')html=b('unlink','− Edificio','−1 PV',!s.linked)+b('link','+ Edificio',s.linked+' de '+(s.settlements+s.cities),s.linked>=s.settlements+s.cities);
  if(k==='invasion')html=b('capture','+ Preso',s.prisoners+' / '+Math.floor(s.prisoners/(c.citiesKnights?3:2))+' PV')+
    b('town','Ocupar','Poblado',s.lostTowns>=s.settlements)+b('freeTown','Liberar','Pobl. '+s.lostTowns,!s.lostTowns)+
    b('city','Ocupar','Ciudad',s.lostCities>=s.cities-s.metropolises)+b('freeCity','Liberar','Ciud. '+s.lostCities,!s.lostCities);
  return `<div class="trade-actions ${k==='cargo'?'cargo-actions':''}">${html}</div>`;
}
function tradeFields(c){
  if(!c.tradeMap)return '';
  let fields='';
  const gold=()=>sheetField('gold','Oro','Saldo actual, incluidos cobros y gastos.');
  switch(c.tradeMap){
    case 'cargo': fields=(E.countsKnights(c)?sheetField('playedKnights','Caballeros jugados','Desde 3 cartas, Mayor ejército da 2 PV. En empate lo conserva su titular.'):'')+sheetField('deliveries','Entregas','1 PV por mercancía entregada.',0,game().players.length>4?54:36)+sheetField('wagon','Mejoras del carromato','Empieza en 0. La cuarta mejora da 1 PV.',0,4)+gold();break;
    case 'rivers':fields=gold()+sheetField('bridges','Puentes','En Banco, cada puente añade 3 de oro.',0,3);break;
    case 'fishing':fields=sheetToggle('boot','Bota vieja','Al asignarla aquí se corrige el dueño. Meta con bota de '+(c.target+c.bootDelta)+' PV.');break;
    case 'caravan':fields=sheetField('linked','Edificios en caravana','Cada poblado o ciudad cuenta una sola vez.',0,9);break;
    case 'invasion':fields=sheetField('prisoners','Prisioneros','Total acumulado, incluidos los canjeados.')+sheetField('lostTowns','Poblados ocupados','Inclúyelos también arriba.',0,5)+sheetField('lostCities','Ciudades ocupadas','Inclúyelas arriba. Excluye las metrópolis.',0,4);break;
  }
  return `<section class="editor-section"><h3>${E.tradeMaps[c.tradeMap].name}</h3><p class="hint">${tradeHint(c)}</p>${fields}</section>`;
}
function tradeNotice(g,s,key){
  return {deliver:'Entrega · +1 PV y '+(s.wagon+1)+' de oro',upgrade:'Mejora '+(s.wagon+1)+'/4'+(s.wagon===3?' · +1 PV':''),
    earn:'+1 de oro',spend:'−1 de oro',bridge:'Puente · +3 de oro',boot:s.boot?'Bota retirada':'Recibe la bota',
    link:'Caravana · +1 PV',unlink:'Caravana · −1 PV',capture:'Prisionero '+(s.prisoners+1)+' · '+Math.floor((s.prisoners+1)/(g.config.citiesKnights?3:2))+' PV',
    town:'Poblado ocupado',freeTown:'Poblado liberado',city:'Ciudad ocupada',freeCity:'Ciudad liberada'}[key];
}
function tradeShort(g,s){
  switch(g.config.tradeMap){
    case 'cargo':return wagonLine(s);
    case 'rivers':return s.gold+' oro'+({1:' · Rico +1','-2':' · Pobre −2'}[E.wealth(g,s)]||'');
    case 'invasion':return s.lostTowns+s.lostCities?'Ocupados · −'+(s.lostTowns+s.lostCities*2)+' PV':'Sin ocupación';
    case 'caravan':return 'Caravana +'+s.linked;
    case 'fishing':return s.boot?'Bota vieja':'';
  }
}

// Quick controls for the road pieces are separate from the barbarian ship.
function wagonLine(s){
  const {mp,minDie}=E.wagonInfo(s);
  return s.gold+' oro · '+mp+' PM · Dado '+(minDie?minDie+(minDie===6?'':'+'):'—');
}
function roadBar(g){
  return `<section class="road-bar" aria-label="Bárbaros de los caminos">
    ${E.roadPositions(g).map((pos,i)=>`<button type="button" data-action="ck-road" data-slot="${i}" aria-label="Bárbaro ${i+1}, ${esc(pos||'sin ubicar')}">
      Bárbaro ${i+1}<small>${esc(pos||'Ubicar')}</small></button>`).join('')}
    <button type="button" data-action="ck-road-info" aria-label="Ayuda de movimiento y expulsión">Mov.<small>Ayuda</small></button>
  </section>`;
}
function roadHelp(g){
  openDialog('Movimiento del carromato',`<div class="cargo-help">
    <p>Los PM son puntos de movimiento. Puedes gastar un trigo una vez por turno para sumar 2 PM.</p>
    <p><b>Tramo propio</b> · 1 PM<br><b>Tramo ajeno</b> · 1 PM y 1 de oro al dueño<br><b>Sin camino</b> · 2 PM<br><b>Con bárbaro</b> · suma 2 PM al coste del tramo.</p>
    <p>${g.config.seafarers?'Los barcos funcionan como los caminos para el movimiento y los peajes. ':''}Al llegar al centro de un destino, detén el carro.</p>
    <h3>Expulsión con el carro</h3>
    <p>Desde un cruce vecino, tira el dado físico una vez por bárbaro en tu turno. Con éxito, muévelo a otro tramo libre de bárbaros. No robas cartas.</p>
    <table><thead><tr><th>Mejoras</th><th>PM</th><th>Dado</th><th>Oro</th></tr></thead><tbody>
    ${[0,1,2,3,4].map(wagon=>{const w=E.wagonInfo({wagon});return `<tr><td>${wagon}</td><td>${w.mp}</td><td>${!w.minDie?'—':w.minDie===6?'6':w.minDie+'–6'}</td><td>${w.income}</td></tr>`}).join('')}</tbody></table>
    <p>La cuarta mejora suma 1 PV. El tablero físico determina las conexiones y el recorrido.</p></div>`);
}
function legacyArmyDialog(owner){
  openDialog('Mayor ejército anterior',`<div class="field"><label for="prior-army">¿Cuántas cartas de caballero había jugado ${esc(owner.name)} antes de esta jugada?</label>
    <input id="prior-army" type="number" name="prior" inputmode="numeric" required min="3" max="999999"></div>
    <p class="hint">Se conservan sus 2 PV. Corrige las demás cantidades en las fichas. Después registra la nueva jugada.</p>`,
    '<button class="btn" type="submit">Guardar recuento anterior</button>',f=>{
      const count=E.integer(f.get('prior'),3,999999);
      commit(n=>{n.stats[owner.id].playedKnights=count;E.resolveArmy(n)},owner.name+' · '+count+' cartas previas');
      closeDialog();
    });
}
function tollDialog(g,p){
  const balance=g.stats[p.id].gold;
  if(!balance)return toast('No queda oro para pagar.');
  openDialog('Peaje de '+esc(p.name),`<div class="toll-picker">
    <div class="toll-amount"><button type="button" aria-label="Restar un tramo" data-toll="-1">−</button>
      <div><strong id="toll-num" aria-live="polite"></strong><small id="toll-left"></small></div>
      <button type="button" aria-label="Sumar un tramo" data-toll="1">+</button></div>
    <p>Toca a quien cobra para pagar</p>
    <div class="toll-grid">${g.players.filter(x=>x.id!==p.id).map(x=>`<button type="button" style="--piece:${piece(x)}" data-pay="${x.id}">
       <strong>${esc(x.name)}</strong><small>${g.stats[x.id].gold} oro</small></button>`).join('')}</div>
    <p class="hint">Un oro por tramo ajeno. Puedes deshacer todo el pago desde Banco.</p></div>`);
  let amount=1;
  const update=()=>{
    $('#toll-num').textContent=amount+(amount===1?' tramo · 1 oro':' tramos · '+amount+' oro');
    $('#toll-left').textContent='Quedan '+(balance-amount)+' de oro';
    $('[data-toll="-1"]').disabled=amount===1;
    $('[data-toll="1"]').disabled=amount>=balance;
  };
  update();
  $('.toll-picker').onclick=e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.dataset.toll){amount+=Number(b.dataset.toll);update();return}
    const receiver=g.players.find(x=>x.id===b.dataset.pay);
    if(receiver){
      try{
        commit(n=>E.payToll(n,p.id,receiver.id,amount),p.name+' → '+receiver.name+' · Peaje de '+amount+' oro');
        closeDialog();
      }catch(err){$('#dialog-error').textContent=err.message}
    }
  };
}
function roadDialog(g,slot){
  const roads=E.roadPositions(g),start=roads[slot];
  const options=[{reason:'place',label:'Ubicar o corregir'},{reason:'seven',label:'Mover por un 7'}];
  for(const p of g.players){
    const s=g.stats[p.id],info=E.wagonInfo(s);
    if(info.minDie)options.push({reason:'wagon',id:p.id,label:p.name+' · Carro · dado '+info.minDie+(info.minDie===6?'':'+')});
    if(g.config.citiesKnights){
      E.knightStates(s).forEach((state,i)=>{
        if(state===2)options.push({reason:'knight',id:p.id,knight:i,label:p.name+' · Nivel '+(1+Math.floor(i/2))+' · '+(i%2?'derecha':'izquierda')});
      });
    }else if(!E.oldArmy(g))options.push({reason:'card',id:p.id,label:p.name+' · Sumar carta de caballero'});
  }
  const shortcuts=Array.from({length:12},(_,i)=>'T'+(i+1));
  openDialog('Bárbaro '+(slot+1)+' del camino',`<div class="road-edit">
    <p class="road-current">${start?'Ahora en <b>'+esc(start)+'</b>':'Sin ubicación registrada'}</p>
    <label for="road-method">Motivo del movimiento</label>
    <select name="reason" id="road-method">${options.map((o,i)=>`<option value="${i}">${esc(o.label)}</option>`).join('')}</select>
    <p id="road-note" class="hint"></p>
    <div id="road-dice" hidden>${[1,2,3,4,5,6].map(d=>`<button type="button" data-roll="${d}" aria-pressed="false">${d}</button>`).join('')}</div>
    <label for="road-position">Tramo de destino</label>
    <input name="position" id="road-position" maxlength="32" autocomplete="off" placeholder="Ej. Castillo norte o 5 y 9">
    <div class="road-presets">${shortcuts.map(name=>`<button type="button" data-road="${name}" aria-pressed="false" ${roads.some(r=>r.toUpperCase()===name)?'disabled':''}>${name}</button>`).join('')}</div>
    <p class="hint">Los códigos T1 a T12 son atajos para los tramos que defina tu mesa. También puedes escribir otro nombre.</p>
    ${start?'<label class="ck-option"><input type="checkbox" name="clear" id="road-clear">Quitar ubicación anotada</label>':''}
    </div>`,'<button type="submit" class="btn" id="road-save">Guardar ubicación</button>',f=>{
      const action=options[Number(f.get('reason'))],dest=f.has('clear')?'':String(f.get('position')||'').trim();
      if(!dest&&!f.has('clear'))throw Error('Selecciona o escribe un tramo.');
      const name=g.players.find(p=>p.id===action.id)?.name;
      const cause={place:'Ubicación',seven:'Tirada de 7',card:'Carta +1',knight:'Caballero desactivado',wagon:'Carro · Dado '+die}[action.reason];
      commit(n=>E.placeRoadBarbarian(n,slot,dest,{...action,die}),
        'Bárbaro '+(slot+1)+' · '+(start||'Inicio')+' → '+(dest||'Sin ubicar')+' · '+(name?name+' · ':'')+cause);
      closeDialog();
    });
  const method=$('#road-method'),field=$('#road-position'),clear=$('#road-clear'),save=$('#road-save');
  let die=null;
  function refresh(){
    const action=options[Number(method.value)],reason=action.reason;
    const w=reason==='wagon'?E.wagonInfo(g.stats[action.id]):null;
    const cleared=!!clear?.checked;
    if(clear)clear.parentElement.hidden=reason!=='place';
    $('#road-dice').hidden=!w;
    $('#road-note').textContent=w?(die&&die<w.minDie?'No lo expulsas. Cierra sin moverlo.':'Anota el dado físico. Necesitas '+w.minDie+' o más. Un intento por bárbaro en tu turno.'):{
      place:'Para mover sin sumar una carta, usa esta opción.',
      seven:'Mueve la figura a otro tramo sin bárbaros.',
      knight:'El caballero activo adyacente quedará inactivo. No avanza el barco bárbaro.',
      card:'Suma una carta jugada y actualiza Mayor ejército. Si ya la anotaste en Logros, usa «Ubicar o corregir».'
    }[reason];
    field.disabled=cleared;
    for(const b of document.querySelectorAll('[data-roll]'))b.setAttribute('aria-pressed',Number(b.dataset.roll)===die);
    for(const b of document.querySelectorAll('[data-road]')){
      b.disabled=cleared||roads.some(r=>r.toUpperCase()===b.dataset.road);
      b.setAttribute('aria-pressed',b.dataset.road===field.value.trim().toUpperCase());
    }
    save.disabled=!!(w&&(!die||die<w.minDie))||(!cleared&&!field.value.trim());
    save.textContent=cleared?'Quitar ubicación':reason==='card'?'Mover y sumar carta':reason==='knight'?'Mover y desactivar':reason==='place'?'Guardar ubicación':'Mover bárbaro';
  }
  method.onchange=()=>{die=null;if(clear)clear.checked=false;refresh()};
  if(clear)clear.onchange=refresh;
  field.oninput=refresh;
  $('.road-edit').onclick=e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.dataset.road)field.value=b.dataset.road;
    if(b.dataset.roll)die=Number(b.dataset.roll);
    refresh();
  };
  refresh();
}
