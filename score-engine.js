/* Shared pure scoring functions. No browser dependencies. */
(function (root) {
  'use strict';
  const MODES = {
    limit: { name: 'Puntos con meta', icon: 'flag', description: 'Una carrera hasta el puntaje elegido.', kind: 'rounds', order: 'high', target: 100 },
    cumulative: { name: 'Carioca', icon: 'cards', description: 'Acumula por rondas. Menos es mejor.', kind: 'rounds', order: 'low', target: 0 },
    free: { name: 'Puntuación libre', icon: 'plus', description: 'Suma, resta y termina cuando quieras.', kind: 'rounds', order: 'high', target: 0 },
    catan: { name: 'Catán', icon: 'hex', description: 'Construcciones, logros y expansiones.', kind: 'sheet', order: 'high', target: 10 },
    seven: { name: '7 Wonders', icon: 'columns', description: 'Ciencia, monedas y todas las categorías.', kind: 'sheet', order: 'high', target: 0 },
    uno: { name: 'UNO', icon: 'cards', description: 'Puntos para quien gana cada mano.', kind: 'rounds', order: 'high', target: 500 },
    domino: { name: 'Dominó', icon: 'dice', description: 'Anota por persona o por equipo.', kind: 'rounds', order: 'high', target: 100 },
    custom: { name: 'Tu propio juego', icon: 'sliders', description: 'Crea tus reglas y categorías de puntos.', kind: 'rounds', order: 'high', target: 0 }
  };
  const CATAN = { settlements: 0, cities: 0, metropolises: 0, vpCards: 0, longestRoad: false, largestArmy: false, harborCaptain: false, defender: 0, merchant: false, scenario: 0, custom: 0, basic: 0, strong: 0, mighty: 0 };
  const SEVEN = { wonder: 0, coins: 0, defeat: 0, victory1: 0, victory3: 0, victory5: 0, civil: 0, commercial: 0, guilds: 0, scienceTablet: 0, scienceGear: 0, scienceCompass: 0, scienceWild: 0, leaders: 0, cities: 0, debt: 0, extra: 0 };
  const clone = value => JSON.parse(JSON.stringify(value));
  const CARIOCA_ROUNDS = [
    ['Dos tríos', 'Forma dos grupos de tres cartas del mismo valor.'],
    ['Un trío y una escala', 'Forma un grupo de tres cartas del mismo valor y una secuencia de cuatro cartas consecutivas de una misma pinta.'],
    ['Dos escalas', 'Forma dos secuencias de cuatro cartas consecutivas de una misma pinta cada una.'],
    ['Tres tríos', 'Forma tres grupos de tres cartas del mismo valor.'],
    ['Dos tríos y una escala', 'Forma dos grupos de tres cartas del mismo valor y una secuencia de cuatro cartas consecutivas de una misma pinta.'],
    ['Un trío y dos escalas', 'Forma un grupo de tres cartas del mismo valor y dos secuencias de cuatro cartas consecutivas de una misma pinta cada una.'],
    ['Tres escalas', 'Forma tres secuencias de cuatro cartas consecutivas de una misma pinta cada una.'],
    ['Cuatro tríos', 'Forma cuatro grupos de tres cartas del mismo valor.'],
    ['Escala sucia', 'Forma una secuencia completa del as al rey. Puedes mezclar pintas.'],
    ['Escala real', 'Forma una secuencia completa del as al rey de una misma pinta.']
  ];
  function cariocaPreset(variant = 'ten') {
    if (!['ten', 'seven'].includes(variant)) throw Error('Variante de Carioca desconocida.');
    return CARIOCA_ROUNDS.slice(0, variant === 'seven' ? 7 : 10).map(([name, description], i) => ({ id: `carioca-${i+1}`, name, description }));
  }
  const hasCariocaPlan = g => g.mode === 'cumulative' && Array.isArray(g.config.cariocaRounds);
  function cariocaProgress(g) {
    if (!hasCariocaPlan(g)) return null;
    const completed = new Set(g.rounds.map(r => r.objectiveId));
    const index = g.config.cariocaRounds.findIndex(r => !completed.has(r.id));
    return { completed: completed.size, total: g.config.cariocaRounds.length, index, objective: index < 0 ? null : g.config.cariocaRounds[index] };
  }
  function roundLabel(g, round = null) {
    if (!hasCariocaPlan(g)) return `Ronda ${round ? g.rounds.indexOf(round)+1 : g.rounds.length+1}`;
    const plan = g.config.cariocaRounds;
    const index = round ? plan.findIndex(r => r.id === round.objectiveId) : cariocaProgress(g).index;
    return index < 0 ? `${plan.length} de ${plan.length} rondas completadas` : `Ronda ${index+1} de ${plan.length} · ${plan[index].name}`;
  }
  function appendRound(g, id, scores) {
    if (g.finished) throw Error('La partida ya está finalizada.');
    const progress = cariocaProgress(g);
    if (progress && !progress.objective) throw Error('Ya completaste todos los objetivos de Carioca.');
    g.rounds.push({ id, scores: clone(scores), ...(progress ? { objectiveId: progress.objective.id } : {}) });
    g.draft = {};
    if (progress && cariocaProgress(g).index === -1) g.finished = true;
  }
  function integer(value, min = -999999, max = 999999) {
    if (typeof value !== 'number' && typeof value !== 'string') throw Error('Escribe un número entero.');
    if (typeof value === 'string' && !/^-?\d+$/.test(value.trim())) throw Error('Escribe un número entero, sin decimales.');
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < min || n > max) throw Error(`Usa un número entero entre ${min} y ${max}.`);
    return n;
  }
  function science(s) {
    const base = [s.scienceTablet, s.scienceGear, s.scienceCompass].map(n => integer(n, 0, 99));
    const wild = integer(s.scienceWild, 0, 20);
    let best = { score: -1, counts: base };
    for (let a = 0; a <= wild; a++) for (let b = 0; b <= wild - a; b++) {
      const counts = [base[0] + a, base[1] + b, base[2] + wild - a - b];
      const score = counts.reduce((sum, n) => sum + n * n, 0) + 7 * Math.min(...counts);
      if (score > best.score) best = { score, counts };
    }
    return best;
  }
  function catanParts(s, c) {
    return { Poblados: s.settlements, Ciudades: s.cities * 2, 'Cartas de victoria': s.vpCards,
      'Gran ruta': s.longestRoad ? 2 : 0, 'Mayor ejército': !c.citiesKnights && s.largestArmy ? 2 : 0,
      'Capitán del puerto': c.harbor && s.harborCaptain ? 2 : 0,
      Metrópolis: c.citiesKnights ? s.metropolises * 2 : 0, Defensor: c.citiesKnights ? s.defender : 0,
      Mercader: c.citiesKnights && s.merchant ? 1 : 0, Escenario: c.seafarers || c.other ? s.scenario : 0, Ajustes: s.custom };
  }
  function sevenParts(s) {
    return { Maravilla: s.wonder, Tesorería: Math.floor(s.coins / 3), Militar: -s.defeat + s.victory1 + s.victory3 * 3 + s.victory5 * 5,
      Civiles: s.civil, Comerciales: s.commercial, Gremios: s.guilds, Ciencia: science(s).score,
      Líderes: s.leaders, Ciudades: s.cities, Deudas: -s.debt, 'Otros ajustes': s.extra };
  }
  const sum = obj => Object.values(obj).reduce((a, b) => a + b, 0);
  // Reference values for the first four Seafarers scenarios (2025 edition).
  const seaGoals = { shores:14, islands:13, fog:12, desert:14, world:12 };
  // One scenario at a time. The Merchant progress card remains independent.
  const tradeMaps = {
    cargo: {name:'Mercaderes y Bárbaros', tab:'Carro', goal:13, ck:15, sea:3, fields:{deliveries:54,wagon:4,gold:999999}},
    fishing: {name:'Los pescadores de Catán', tab:'Bota', goal:10, ck:13, sea:0, fields:{}},
    rivers: {name:'Los ríos de Catán', tab:'Ríos', goal:10, ck:13, sea:0, fields:{gold:999999,bridges:3}},
    caravan: {name:'La gran caravana', tab:'Caravana', goal:12, ck:15, sea:2, fields:{linked:9}},
    invasion: {name:'El ataque de los bárbaros', tab:'Costa', goal:12, ck:13, sea:0, fields:{prisoners:999999,lostTowns:5,lostCities:4}}
  };
  const hasFleet = c => c.citiesKnights && c.tradeMap!=='invasion';
  const startCity = c => c.citiesKnights || ['invasion','cargo'].includes(c.tradeMap);
  const goalFor = (g,id) => g.config.target + (g.mode==='catan' && g.config.tradeMap==='fishing' && g.stats[id].boot ? (g.config.bootDelta??1) : 0);
  function tradeConflict(c) {
    if(!c.seafarers || !c.tradeMap) return false;
    return (['cargo','invasion'].includes(c.tradeMap) && ['islands','fog','world'].includes(c.seaMap))
      || (c.tradeMap==='caravan' && c.seaMap==='fog');
  }
  function wealth(g,s) {
    const coins=g.players.map(p=>g.stats[p.id].gold);
    if(s.gold===Math.min(...coins)) return -2;
    return s.gold===Math.max(...coins) && coins.filter(v=>v===s.gold).length===1 ? 1 : 0;
  }
  function tradeParts(g,s) {
    const c=g.config;
    switch(c.tradeMap) {
      case 'cargo': return {Entregas:s.deliveries,'Carromato completo':Number(s.wagon===4)};
      case 'caravan': return {Caravana:s.linked};
      case 'rivers': return {'Riqueza en oro':wealth(g,s)};
      case 'invasion': return {Prisioneros:Math.floor(s.prisoners/(c.citiesKnights?3:2)),'Ocupación':-(s.lostTowns+2*s.lostCities)};
      default: return {};
    }
  }
  // Carromatos. Only record the three road pieces, never the C&K fleet.
  const wagonInfo=s=>({mp:[4,5,6,7,7][s.wagon],minDie:[null,6,5,4,3][s.wagon],income:s.wagon+1});
  const countsKnights=c=>c.tradeMap==='cargo'&&!c.citiesKnights;
  const roadPositions=g=>g.roadBarbarians??['','',''];
  function checkCargo(g) {
    if(g.mode!=='catan'||g.config.tradeMap!=='cargo'||g.finished)throw Error('Carromatos no está disponible.');
  }
  function payToll(g,payer,recipient,amount=1){
    checkCargo(g);
    const from=playing(g,payer),to=playing(g,recipient);
    if(payer===recipient)throw Error('Elige a otro jugador para el peaje.');
    const coins=integer(amount,1,999999);
    if(from.gold<coins)throw Error('El jugador no tiene suficiente oro.');
    const balance=integer(to.gold+coins,0,999999);
    from.gold-=coins;
    to.gold=balance;
  }
  function checkRoads(roads){
    if(!Array.isArray(roads)||roads.length!==3||roads.some(v=>typeof v!=='string'||v.length>32||/[\x00-\x1f]/.test(v)))
      throw Error('Revisa las tres ubicaciones de los bárbaros.');
    const names=roads.map(x=>x.trim().replace(/\s+/g,' ').toLowerCase()).filter(Boolean);
    if(new Set(names).size!==names.length)throw Error('Ya hay un bárbaro en ese tramo.');
  }
  // A previous manual title is preserved until the owner enters the real count.
  function oldArmy(g){
    return countsKnights(g.config)&&g.players.find(p=>g.stats[p.id].largestArmy&&g.stats[p.id].playedKnights===undefined);
  }
  function resolveArmy(g){
    if(!countsKnights(g.config))return;
    const rows=g.players.map(p=>g.stats[p.id]);
    if(oldArmy(g)){
      if(rows.some(s=>s.playedKnights>0))throw Error('Primero anota las cartas del titular de Mayor ejército en su ficha.');
      return;
    }
    const max=Math.max(...rows.map(s=>s.playedKnights||0));
    const leaders=rows.filter(s=>max>=3&&s.playedKnights===max);
    const owner=leaders.length===1?leaders[0]:leaders.find(s=>s.largestArmy);
    for(const row of rows)row.largestArmy=row===owner;
  }
  function playKnightCard(g,id){
    checkCargo(g);
    const row=playing(g,id);
    if(!countsKnights(g.config))throw Error('Usa los caballeros del tablero.');
    if(oldArmy(g))throw Error('Anota primero las cartas jugadas del titular de Mayor ejército.');
    row.playedKnights=integer((row.playedKnights??0)+1,1,999999);
    resolveArmy(g);
  }
  function placeRoadBarbarian(g,slot,destination,{reason='place',id,knight,die}={}){
    checkCargo(g);
    const roads=roadPositions(g).slice();
    slot=integer(slot,0,2);
    if(typeof destination!=='string'||!['place','seven','card','knight','wagon'].includes(reason))throw Error('Movimiento inválido.');
    const label=destination.trim().replace(/\s+/g,' ');
    if(!label&&reason!=='place')throw Error('Indica un tramo de destino.');
    if(reason!=='place'&&label.toLowerCase()===roads[slot].toLowerCase())throw Error('Elige un tramo diferente.');
    roads[slot]=label;
    checkRoads(roads);
    if(reason==='wagon'){
      const info=wagonInfo(playing(g,id));
      if(!info.minDie||integer(die,1,6)<info.minDie)throw Error('El carromato no expulsa al bárbaro con esa tirada.');
    }
    if(reason==='knight'){
      if(!g.config.citiesKnights)throw Error('Necesitas Ciudades y Caballeros.');
      const s=playing(g,id),states=knightStates(s);
      knight=integer(knight,0,5);
      if(states[knight]!==2)throw Error('Selecciona un caballero activo.');
      states[knight]=1;setKnights(s,states);
    }
    if(reason==='card')playKnightCard(g,id);
    g.roadBarbarians=roads;
  }
  function validateTrade(g) {
    const c=g.config, k=c.tradeMap;
    if(k===undefined || k==='')return;
    if(typeof k!=='string' || !Object.hasOwn(tradeMaps,k)) throw Error('Escenario de Mercaderes y Bárbaros inválido.');
    if(tradeConflict(c)) throw Error('Elige otro mapa de Navegantes para este escenario.');
    const rows=g.players.map(p=>g.stats[p.id]);
    if(k==='fishing' && (![1,-1].includes(c.bootDelta??1) || (c.bootDelta===-1 && c.target<2) ||
      rows.some(s=>typeof s.boot!=='boolean') || rows.filter(s=>s.boot).length>1)) throw Error('Revisa la bota vieja y la meta de victoria.');
    if(k==='cargo'){
      checkRoads(roadPositions(g));
      if(countsKnights(c)) {
        for(const s of rows)if(s.playedKnights!==undefined)s.playedKnights=integer(s.playedKnights,0);
        resolveArmy(g);
      }else if(rows.some(s=>s.largestArmy||s.playedKnights))throw Error('No hay Mayor ejército con Ciudades y Caballeros.');
    }
    if(k==='cargo' && rows.some(s=>s.longestRoad))throw Error('No se usa la Gran ruta en este escenario.');
    if(k==='invasion' && (g.barbarianSteps || rows.some(s=>s.largestArmy || s.defender)))throw Error('En este escenario no hay barco bárbaro, Defensor ni Mayor ejército.');
    if(k==='cargo' && c.cargoCards!==undefined)c.cargoCards=integer(c.cargoCards,0,15);
    if(k==='fishing' && c.bootDelta===undefined)c.bootDelta=1;
    if(cardCount(g)>cardLimit(g))throw Error('Revisa el número de cartas de victoria de esta partida.');
    for(const s of rows) {
      for(const [key,max] of Object.entries(tradeMaps[k].fields)) s[key]=integer(s[key],0,max);
      if(k==='caravan' && s.linked>s.settlements+s.cities) throw Error('Cuenta una vez cada edificio unido a la caravana.');
      if(k==='invasion' && (s.lostTowns>s.settlements || s.lostCities>s.cities-s.metropolises))
        throw Error('Solo se pueden ocupar poblados y ciudades existentes sin metrópolis.');
    }
    if(k==='cargo' && rows.reduce((n,s)=>n+s.deliveries,0)>(rows.length>4?54:36))throw Error('No quedan fichas de mercancía.');
  }
  function tradeMove(g,id,key) {
    const s=playing(g,id), k=g.config.tradeMap;
    if(!k)throw Error('Activa Mercaderes y Bárbaros.');
    const change=(field,delta,max=999999)=>{s[field]=integer(s[field]+delta,0,max)};
    if(k==='cargo' && key==='deliver') {
      const limit=g.players.length>4?54:36;
      if(g.players.reduce((n,p)=>n+g.stats[p.id].deliveries,0)>=limit)throw Error('No quedan fichas de mercancía.');
      change('gold',1+s.wagon); s.deliveries++;
    } else if(k==='cargo' && key==='upgrade') change('wagon',1,4);
    else if(['rivers','cargo'].includes(k) && ['earn','spend'].includes(key)) change('gold',key==='earn'?1:-1);
    else if(k==='rivers' && key==='bridge') {
      if(s.bridges>=3)throw Error('Ya construiste tus tres puentes.');
      change('gold',3); s.bridges++;
    } else if(k==='fishing' && key==='boot') {
      const owner=g.players.find(p=>g.stats[p.id].boot);
      if(owner && owner.id!==id && visibleTotal(g,id)<visibleTotal(g,owner.id))throw Error('Pasa la bota a alguien con iguales o más PV visibles.');
      for(const p of g.players) g.stats[p.id].boot=p.id===id && owner?.id!==id;
    } else if(k==='caravan' && ['link','unlink'].includes(key)) change('linked',key==='link'?1:-1,s.settlements+s.cities);
    else if(k==='invasion' && key==='capture') change('prisoners',1);
    else if(k==='invasion' && ['town','city','freeTown','freeCity'].includes(key)) {
      const town=key==='town'||key==='freeTown';
      change(town?'lostTowns':'lostCities',key.startsWith('free')?-1:1,town?s.settlements:s.cities-s.metropolises);
    } else throw Error('Acción no disponible en este escenario.');
  }
  function suggestedGoal(c) {
    const harbor = c.harbor ? 1 : 0;
    if(c.tradeMap) {
      if(!Object.hasOwn(tradeMaps,c.tradeMap) || tradeConflict(c))return null;
      const t=tradeMaps[c.tradeMap];
      if(!c.seafarers)return (c.citiesKnights?t.ck:t.goal)+harbor;
      if(c.citiesKnights || !Object.hasOwn(seaGoals,c.seaMap))return null;
      return seaGoals[c.seaMap]+t.sea+harbor;
    }
    if (!c.seafarers) return (c.citiesKnights ? 13 : 10) + harbor;
    return Object.hasOwn(seaGoals,c.seaMap) ? seaGoals[c.seaMap] + harbor + (c.citiesKnights ? 2 : 0) : null;
  }
  function newCatanStats(config) {
    const s = clone(CATAN);
    if(config.tradeMap && Object.hasOwn(tradeMaps,config.tradeMap)){
      for(const field of Object.keys(tradeMaps[config.tradeMap].fields))s[field]=0;
      if(config.tradeMap==='fishing')s.boot=false;
      if(config.tradeMap==='cargo' && config.standardStart)s.gold=5;
    }
    if (config.standardStart) {
      s.settlements = startCity(config) ? 1 : 2;
      s.cities = startCity(config) ? 1 : 0;
    }
    return s;
  }
  function islandBonus(config) {
    if (config.seaMap==='world') return 1;
    return ['shores','desert','islands'].includes(config.seaMap) ? 2 : 0;
  }
  function seaMove(g,id,action) {
    if (g.mode !== 'catan' || !g.config.seafarers || g.finished || !g.players.some(p=>p.id===id)) throw Error('Navegantes no está disponible.');
    const s = g.stats[id];
    if (action === 'point') s.scenario = integer(s.scenario+1,0);
    else if (action === 'route') {
      claim(g,id,'longestRoad');
    } else if (action === 'landing') {
      const bonus = integer(s.scenario+islandBonus(g.config),0);
      bankMove(g,id,'settlements');
      s.scenario = bonus;
    } else throw Error('Movimiento de Navegantes no disponible.');
  }
  const progressNames = {printing:'Imprenta',constitution:'Constitución'};
  const metroNames = {science:'Ciencia',trade:'Comercio',politics:'Política'};
  const voyage = 7;
  const cardLimit = g => g.config.citiesKnights ? 2 : g.config.tradeMap==='invasion' ? 0 : g.config.tradeMap==='cargo' ? (g.config.cargoCards??(g.players.length<=4?3:5)) : 5;
  const cardCount = g => g.players.reduce((sum,p)=>sum+g.stats[p.id].vpCards,0);
  const namedOwner = (g,field,key) => g.players.find(p=>g.stats[p.id][field]?.[key]);
  function playing(g,id) {
    if (g.mode!=='catan' || g.finished || !g.players.some(p=>p.id===id)) throw Error('Jugador no disponible.');
    return g.stats[id];
  }
  function claim(g,id,key) {
    const s=playing(g,id), c=g.config;
    const enabled={longestRoad:c.tradeMap!=='cargo',largestArmy:!c.citiesKnights && c.tradeMap!=='invasion',merchant:c.citiesKnights,harborCaptain:c.harbor};
    if(key==='largestArmy'&&countsKnights(c)&&g.players.some(p=>g.stats[p.id].playedKnights!==undefined))
      throw Error('Mayor ejército se asigna según las cartas jugadas.');
    if (!Object.hasOwn(enabled,key) || !enabled[key]) throw Error('Logro no disponible.');
    const give=!s[key];
    for (const p of g.players) g.stats[p.id][key]=give && p.id===id;
  }
  function addCard(g,id,key) {
    const s=playing(g,id);
    if (cardCount(g)>=cardLimit(g)) throw Error('Ya se anotaron todas las cartas de victoria.');
    if (g.config.citiesKnights) {
      if (!Object.hasOwn(progressNames,key) || namedOwner(g,'progress',key)) throw Error('Esta carta ya está anotada o no existe.');
      if (g.players.some(p=>g.stats[p.id].vpCards>Object.keys(g.stats[p.id].progress||{}).length))
        throw Error('Identifica primero la carta antigua en la ficha de su dueño.');
      s.progress={...s.progress,[key]:true};
    } else if (key!=='vpCards') throw Error('Usa las cartas del juego base.');
    s.vpCards++;
  }
  // Old games only record totals. Never guess the color or card of a saved point.
  function metropolis(g,id,key) {
    const s=playing(g,id);
    if (!g.config.citiesKnights || !Object.hasOwn(metroNames,key)) throw Error('Metrópolis no disponible.');
    if (g.players.some(p=>g.stats[p.id].metropolises>Object.keys(g.stats[p.id].metro||{}).length))
      throw Error('Identifica las metrópolis antiguas en la ficha de cada titular.');
    const owner=namedOwner(g,'metro',key);
    if (owner && g.stats[owner.id].metro[key]===5) throw Error('Esta metrópolis ya está asegurada en nivel 5.');
    if (owner?.id!==id && s.cities-(g.config.tradeMap==='invasion'?s.lostCities:0)<=s.metropolises) throw Error('Necesitas una ciudad sin metrópolis.');
    if (owner && owner.id!==id) {
      const prev=g.stats[owner.id];
      delete prev.metro[key];
      prev.metropolises--;
    }
    s.metro={...s.metro,[key]:owner?5:4};
    s.metropolises=Object.keys(s.metro).length;
  }
  function advanceBarbarians(g) {
    if (g.mode!=='catan'||g.finished||!hasFleet(g.config) || (g.barbarianSteps||0)>=voyage)
      throw Error('No puedes avanzar más. Revisa el ataque.');
    g.barbarianSteps=(g.barbarianSteps||0)+1;
  }
  function visibleTotal(g,id) {
    return total(g,id) - (!g.finished && !g.config.citiesKnights ? g.stats[id].vpCards : 0);
  }
  function checkAwards(g) {
    for (const [field,count,types] of [['progress','vpCards',progressNames],['metro','metropolises',metroNames]]) {
      const taken=new Set();
      for (const {id} of g.players) {
        const s=g.stats[id], values=s[field];
        if (values===undefined) continue;
        if (!values || typeof values!=='object' || Array.isArray(values) || Object.keys(values).length!==s[count])
          throw Error('Revisa las cartas y metrópolis identificadas.');
        for (const [k,v] of Object.entries(values)) {
          if (!Object.hasOwn(types,k) || (field==='progress' ? v!==true : ![4,5].includes(v)))
            throw Error('Carta o metrópolis inválida.');
          if (taken.has(k)) throw Error(types[k]+' ya está asignada a otro jugador.');
          taken.add(k);
        }
      }
    }
  }
  // Older saves can exceed today's limits. Permit corrections, never increase an excess.
  function checkChange(before,next) {
    if (next.mode!=='catan') return;
    if (cardCount(next)>Math.max(cardLimit(next),cardCount(before)))
      throw Error('Hay '+cardLimit(next)+' cartas de victoria en total para toda la mesa.');
    for (const p of next.players) {
      const s=next.stats[p.id],old=before.stats[p.id];
      if (s.settlements>Math.max(5,old.settlements+Math.max(0,old.cities-s.cities)))
        throw Error('Solo hay 5 poblados. Los adicionales se generan al perder ciudades.');
    }
  }
  // Keep the original active counters. Only inactive pieces need additional slots.
  function knightStates(s) {
    return Array.from({length:6},(_,i)=>knightActive(s,knightTypes[Math.floor(i/2)],i%2) ? 2 : s.inactive?.includes(i) ? 1 : 0);
  }
  function setKnights(s, states) {
    if (!Array.isArray(states) || states.length!==6 || states.some(v=>![0,1,2].includes(v))) throw Error('Revisa los seis caballeros.');
    s.rightKnights = [];
    s.inactive = states.flatMap((v,i)=>v===1?[i]:[]);
    knightTypes.forEach((k,i)=>{
      const left = states[i*2]===2, right = states[i*2+1]===2;
      s[k] = Number(left)+Number(right);
      if (right && !left) s.rightKnights.push(k);
    });
    if (!s.rightKnights.length) delete s.rightKnights;
  }
  // A dislodged piece and the associated play must undo as a single move.
  function retireKnight(g,id,index,reason='displaced',otherId=null,attackerSlot=null) {
    const stats=playing(g,id);
    if(!g.config.citiesKnights || !['displaced','deserter'].includes(reason)) throw Error('Retiro no disponible.');
    if((g.barbarianSteps||0)>=voyage)throw Error('Resuelve primero el ataque bárbaro.');
    const i=integer(index,0,5),states=knightStates(stats),state=states[i],rank=1+Math.floor(i/2);
    if(!state)throw Error('Esa ficha ya está en la reserva.');
    if(id===otherId || (attackerSlot!==null && (otherId===null||reason!=='displaced')))throw Error('Revisa el otro caballero.');
    let target=null,others=null,destination=null;
    if(otherId!==null){
      target=playing(g,otherId);
      others=knightStates(target);
      if(reason==='deserter'){
        const left=(rank-1)*2;
        destination=[left,left+1].find(n=>!others[n]);
        if(destination===undefined)throw Error('No hay fichas libres de ese nivel. Elige «Sin reemplazo».');
        others[destination]=state;
      }else{
        destination=integer(attackerSlot,0,5);
        if(others[destination]!==2||Math.floor(destination/2)+1<=rank)
          throw Error('El atacante debe estar activo y tener mayor fuerza.');
        others[destination]=1;
      }
    }
    states[i]=0;
    setKnights(stats,states);
    if(target)setKnights(target,others);
    return {rank,state,destination};
  }

  function moveKnight(g,id,index,promote=false,destination) {
    if (g.mode!=='catan' || !g.config.citiesKnights || g.finished || !g.players.some(p=>p.id===id)) throw Error('Caballero no disponible.');
    const s=g.stats[id], states=knightStates(s), i=integer(index,0,5);
    if (promote) {
      const first = 2*Math.floor(i/2)+2;
      const dest = destination===undefined
        ? [first,first+1].find(j=>states[j]===0)
        : integer(destination,0,5);
      if (!states[i] || ![first,first+1].includes(dest) || states[dest]!==0) throw Error('No hay ficha disponible en el siguiente rango.');
      states[dest]=states[i];
      states[i]=0;
    } else {
      if (i>=2 && !states[i]) throw Error('Asciende un caballero de rango inferior.');
      states[i]=states[i]===1?2:1;
    }
    setKnights(s,states);
  }
  const knightTypes = ['basic', 'strong', 'mighty'];
  const knightStrength = s => s.basic + 2 * s.strong + 3 * s.mighty;
  // Counts remain authoritative for older saves and the full editor.
  // Only a single active knight on the right needs extra position information.
  function knightActive(s, type, slot) {
    return s[type] === 2 || (s[type] === 1 && slot === (s.rightKnights?.includes(type) ? 1 : 0));
  }
  function bankMove(g, id, key, slot) {
    if (g.mode !== 'catan' || g.finished || !g.players.some(p => p.id === id)) throw Error('Movimiento de Catán no disponible.');
    const s = g.stats[id];
    if (key === 'settlements') {
      if (s.settlements >= 5 || s.settlements + s.cities >= 9) throw Error('No quedan poblados disponibles.');
      s.settlements++;
    } else if (key === 'cities') {
      if (s.settlements<=(g.config.tradeMap==='invasion'?s.lostTowns:0) || s.cities >= 4) throw Error('Necesitas un poblado y una ciudad disponible.');
      s.settlements--;
      s.cities++;
    } else {
      if (!g.config.citiesKnights || !knightTypes.includes(key) || ![0, 1].includes(slot)) throw Error('Caballero no disponible.');
      const active = [knightActive(s, key, 0), knightActive(s, key, 1)];
      active[slot] = !active[slot];
      s[key] = Number(active[0]) + Number(active[1]);
      s.rightKnights = (s.rightKnights || []).filter(k => k !== key);
      if (!active[0] && active[1]) s.rightKnights.push(key);
    }
    validateCatan(s);
  }
  function resolveCatanAttack(g) {
    if (g.mode !== 'catan' || !hasFleet(g.config) || g.finished) throw Error('Ataque no disponible.');
    const d = defense(g);
    g.barbarianSteps = 0;
    g.attacks=(g.attacks||0)+1;
    if (d.safe && d.affected.length === 1) g.stats[d.affected[0]].defender++;
    if (!d.safe) for (const id of d.affected) {
      g.stats[id].cities--;
      g.stats[id].settlements++;
    }
    for (const p of g.players) {
      const s = g.stats[p.id];
      setKnights(s, knightStates(s).map(v=>v ? 1 : 0));
    }
  }
  function defense(g) {
    const rows = g.players.map(p => ({ id: p.id, strength: knightStrength(g.stats[p.id]), vulnerable: g.stats[p.id].cities > g.stats[p.id].metropolises }));
    const attack = g.players.reduce((n, p) => n + g.stats[p.id].cities, 0);
    const strength = rows.reduce((n, p) => n + p.strength, 0);
    const safe = strength >= attack;
    const eligible = safe ? rows : rows.filter(p => p.vulnerable);
    const extreme = eligible.length ? (safe ? Math.max(...eligible.map(p => p.strength)) : Math.min(...eligible.map(p => p.strength))) : 0;
    return { attack, strength, safe, affected: attack || strength ? eligible.filter(p => p.strength === extreme).map(p => p.id) : [] };
  }
  const kind = g => g.mode === 'custom' ? g.config.kind : MODES[g.mode].kind;
  // Keep later hands available for auditing and reversing corrections.
  function scoringCount(g) {
    if(g.mode!=='uno'||!g.config.target)return g.rounds.length;
    const totals=new Map(g.players.map(p=>[p.id,0]));
    for(let i=0;i<g.rounds.length;i++){
      for(const [id,n] of Object.entries(g.rounds[i].scores)){
        totals.set(id,totals.get(id)+n);
        if(totals.get(id)>=g.config.target)return i+1;
      }
    }
    return g.rounds.length;
  }
  function parts(g, id) {
    if (g.mode === 'catan') return {...catanParts(g.stats[id], g.config), ...tradeParts(g,g.stats[id])};
    if (g.mode === 'seven') return sevenParts(g.stats[id]);
    if (kind(g) === 'sheet') return Object.fromEntries(g.config.categories.map(c => [c.name, (g.stats[id][c.id] || 0) * c.factor]));
    return { Rondas: g.rounds.slice(0,scoringCount(g)).reduce((total, r) => total + r.scores[id], 0) };
  }
  const total = (g, id) => sum(parts(g, id));
  function ranking(g) {
    const rows = g.players.map(p => ({ ...p, total: total(g, p.id), coins: g.mode === 'seven' ? g.stats[p.id].coins : 0 }));
    const won = p => Number(g.mode==='catan' && g.finished && p.id===g.winnerId);
    const compare = (a, b) => won(b)-won(a) || (g.config.order === 'low' ? a.total - b.total : b.total - a.total) || b.coins - a.coins;
    rows.sort(compare);
    rows.forEach((p, i) => { p.rank = i && compare(p, rows[i - 1]) === 0 ? rows[i - 1].rank : i + 1; });
    return rows;
  }
  const reached = g => g.config.target > 0 && g.players.some(p => total(g, p.id) >= goalFor(g,p.id));
  const defaultConfig = mode => ({ order: MODES[mode].order, target: MODES[mode].target, roundLimit: mode === 'cumulative' ? 10 : 0, kind: 'rounds', citiesKnights: false, seafarers: false, harbor: false, other: false, categories: [], ...(mode === 'cumulative' ? { cariocaVariant: 'ten', cariocaRounds: cariocaPreset() } : {}) });
  function newGame(id, mode, name, players, config) {
    return validateGame({ ...(mode==='catan'&&config.tradeMap&&players.length>4?{seat:0}:{}), ...(mode==='catan'&&hasFleet(config)?{attacks:0}:{}), version: 2, id, mode, name: name || MODES[mode].name, players: clone(players), config: clone(config), rounds: [], stats: Object.fromEntries(players.map(p => [p.id, mode === 'catan' ? newCatanStats(config) : mode === 'seven' ? clone(SEVEN) : {}])), draft: {}, finished: false, winnerId: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  }
  function validateCatan(s) {
    for (const [key, initial] of Object.entries(CATAN)) {
      if (typeof initial === 'boolean') { if (typeof s[key] !== 'boolean') throw Error('Bonificación de Catán inválida.'); }
      else s[key] = integer(s[key], key === 'custom' ? -999999 : 0, ({ settlements: 9, cities: 4, metropolises: 3, basic: 2, strong: 2, mighty: 2 })[key] || 999999);
    }
    if (s.rightKnights !== undefined) {
      const right = knightTypes.filter(k => s[k] === 1 && Array.isArray(s.rightKnights) && s.rightKnights.includes(k));
      if (right.length) s.rightKnights = right;
      else delete s.rightKnights;
    }
    if (s.inactive !== undefined) {
      if (!Array.isArray(s.inactive) || s.inactive.length>6) throw Error('Caballeros inactivos inválidos.');
      s.inactive = knightStates(s).flatMap((v,i)=>v===1?[i]:[]);
    }
    if (s.metropolises > s.cities) throw Error('Las metrópolis deben estar incluidas en las ciudades.');
    if (s.settlements + s.cities > 9) throw Error('El conjunto de piezas permite hasta 9 construcciones. Usa un ajuste para escenarios con piezas adicionales.');
  }
  function validateGame(input) {
    if (!input || input.version !== 2 || !Object.hasOwn(MODES, input.mode)) throw Error('El archivo no es una partida compatible.');
    const g = clone(input);
    const textOK = (s, max = 40) => typeof s === 'string' && s.trim().length > 0 && s.length <= max;
    const idOK = s => typeof s === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(s) && !['__proto__', 'constructor', 'prototype'].includes(s);
    if (!idOK(g.id) || !textOK(g.name, 60)) throw Error('Nombre o identificador de partida inválido.');
    if (!Array.isArray(g.players) || g.players.length < 2 || g.players.length > 12) throw Error('La partida necesita entre 2 y 12 participantes.');
    if (g.mode === 'seven' && (g.players.length < 3 || g.players.length > 7)) throw Error('7 Wonders necesita de 3 a 7 jugadores.');
    if (g.mode === 'catan' && (g.players.length < 3 || g.players.length > 6)) throw Error('Catán necesita de 3 a 6 jugadores; 5–6 requiere la ampliación.');
    if (g.mode === 'uno' && g.players.length > 10) throw Error('UNO admite hasta 10 jugadores.');
    const ids = new Set(), names = new Set();
    for (const p of g.players) {
      if (!idOK(p.id) || !textOK(p.name, 28) || ids.has(p.id) || names.has(p.name.trim().toLocaleLowerCase())) throw Error('Los participantes deben tener nombres distintos.');
      ids.add(p.id); names.add(p.name.trim().toLocaleLowerCase()); p.color = integer(p.color, 0, 11);
    }
    const c = g.config;
    if (!c || !['high', 'low'].includes(c.order) || !['rounds', 'sheet'].includes(c.kind)) throw Error('Reglas de puntuación inválidas.');
    c.target = integer(c.target, 0); c.roundLimit = integer(c.roundLimit, 0, 500);
    // Missing plans identify old games. Never infer objectives from their round count.
    if (c.cariocaRounds !== undefined) {
      if (g.mode !== 'cumulative' || !Array.isArray(c.cariocaRounds) || c.cariocaRounds.length < 1 || c.cariocaRounds.length > 50) throw Error('Carioca necesita entre 1 y 50 objetivos.');
      if (!['ten', 'seven', 'custom'].includes(c.cariocaVariant)) throw Error('Variante de Carioca inválida.');
      const objectiveIds = new Set();
      for (const r of c.cariocaRounds) {
        if (!r || !idOK(r.id) || objectiveIds.has(r.id) || !textOK(r.name, 80) || !textOK(r.description, 400)) throw Error('Revisa los nombres y las descripciones de las rondas de Carioca.');
        objectiveIds.add(r.id);
      }
      if (c.order !== 'low' || c.target !== 0 || c.roundLimit !== c.cariocaRounds.length) throw Error('En Carioca con objetivos gana el menor puntaje al completar la secuencia.');
    }
    for (const k of ['citiesKnights', 'seafarers', 'harbor', 'other']) if (typeof c[k] !== 'boolean') throw Error('Configuración de expansiones inválida.');
    if (!Array.isArray(c.categories) || c.categories.length > 16) throw Error('Usa hasta 16 categorías.');
    const catIds = new Set(), catNames = new Set();
    for (const cat of c.categories) {
      if (!idOK(cat.id) || !textOK(cat.name, 32) || catIds.has(cat.id) || catNames.has(cat.name.toLocaleLowerCase())) throw Error('Las categorías deben tener nombres distintos.');
      cat.factor = integer(cat.factor, -100, 100); catIds.add(cat.id); catNames.add(cat.name.toLocaleLowerCase());
    }
    if (g.mode === 'custom' && c.kind === 'sheet' && !c.categories.length) throw Error('Agrega al menos una categoría.');
    if (['limit', 'uno', 'catan'].includes(g.mode) && c.target === 0) throw Error('Este modo necesita una meta mayor que cero.');
    if (['catan', 'seven', 'uno', 'limit'].includes(g.mode) && c.order !== 'high') throw Error('En este modo gana el mayor puntaje.');
    if (!Array.isArray(g.rounds) || g.rounds.length > 500) throw Error('El máximo es de 500 rondas por partida.');
    for (const r of g.rounds) {
      if (!idOK(r.id) || !r.scores) throw Error('Ronda inválida.');
      r.scores = Object.fromEntries([...ids].map(id => [id, integer(r.scores[id])]));
      if (g.mode === 'uno' && (Object.values(r.scores).some(n => n < 0) || Object.values(r.scores).filter(n => n > 0).length > 1)) throw Error('En UNO los puntos de la mano se asignan a una sola persona.');
    }
    if (new Set(g.rounds.map(r => r.id)).size !== g.rounds.length) throw Error('Hay rondas duplicadas.');
    if (hasCariocaPlan(g)) {
      const objectiveIds = new Set(c.cariocaRounds.map(r => r.id));
      if (g.rounds.some(r => !objectiveIds.has(r.objectiveId)) || new Set(g.rounds.map(r => r.objectiveId)).size !== g.rounds.length) throw Error('Los objetivos guardados deben existir y no repetirse.');
    } else if (g.mode === 'cumulative' && g.rounds.some(r => r.objectiveId !== undefined)) throw Error('Falta la secuencia de objetivos de esta partida.');
    if (!g.stats || !g.draft || typeof g.finished !== 'boolean' || (g.winnerId !== null && !ids.has(g.winnerId))) throw Error('Datos de partida inválidos.');
    for (const id of ids) {
      if (g.draft[id] !== undefined && g.draft[id] !== '') integer(g.draft[id]);
      const s = g.stats[id]; if (!s || typeof s !== 'object' || Array.isArray(s)) throw Error('Ficha de jugador inválida.');
      if (g.mode === 'catan') validateCatan(s);
      else if (g.mode === 'seven') for (const key of Object.keys(SEVEN)) s[key] = integer(s[key], key === 'extra' ? -999999 : 0, key === 'scienceWild' ? 20 : key.startsWith('science') ? 99 : 999999);
      else if (kind(g) === 'sheet') for (const cat of c.categories) s[cat.id] = integer(s[cat.id] ?? 0);
    }
    if (g.mode === 'catan') {
      if (c.standardStart !== undefined && typeof c.standardStart !== 'boolean') throw Error('Inicio de Catán inválido.');
      if (c.seaMap !== undefined && (!['custom','shores','islands','fog','desert','world'].includes(c.seaMap))) throw Error('Escenario de Navegantes inválido.');
      checkAwards(g);
      validateTrade(g);
      if (g.attacks!==undefined) g.attacks=integer(g.attacks,0);
      if (g.barbarianSteps !== undefined) g.barbarianSteps=integer(g.barbarianSteps,0,99);
      if (g.players.reduce((n, p) => n + g.stats[p.id].metropolises, 0) > 3) throw Error('Solo hay tres metrópolis en la partida.');
      for (const k of ['longestRoad', 'largestArmy', 'harborCaptain', 'merchant']) if (g.players.filter(p => g.stats[p.id][k]).length > 1) throw Error('Una bonificación exclusiva no puede pertenecer a dos jugadores.');
    }
    if (![g.createdAt, g.updatedAt].every(d => typeof d === 'string' && Number.isFinite(Date.parse(d)))) throw Error('Fecha de partida inválida.');
    if(g.mode==='uno'){
      g.winnerId=null;
      if(reached(g))g.draft={};
    }
    g.moves=Array.isArray(g.moves)?g.moves.filter(m=>typeof m==='string').slice(-80).map(m=>m.slice(0,390)):[];
    if(!Number.isInteger(g.seat)||g.seat<0||g.seat>=g.players.length)delete g.seat;
    if(!Number.isSafeInteger(g.playMs)||g.playMs<0)g.playMs=0;
    return g;
  }
  const api = { wagonInfo, countsKnights, roadPositions, placeRoadBarbarian, payToll, playKnightCard, oldArmy, resolveArmy, tradeMaps, tradeMove, validateTrade, startCity, hasFleet, goalFor, wealth, tradeConflict, scoringCount, MODES, CATAN, SEVEN, clone, integer, science, catanParts, sevenParts, defense, knightStrength, knightActive, knightStates, setKnights, moveKnight, retireKnight, suggestedGoal, islandBonus, progressNames, metroNames, voyage, cardLimit, cardCount, claim, addCard, namedOwner, metropolis, advanceBarbarians, visibleTotal, checkChange, seaMove, bankMove, resolveCatanAttack, parts, total, ranking, reached, kind, defaultConfig, newGame, validateGame, validateCatan, cariocaPreset, hasCariocaPlan, cariocaProgress, roundLabel, appendRound };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ScoreEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
