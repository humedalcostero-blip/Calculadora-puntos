const {test} = require('node:test');
const assert = require('node:assert/strict');
const E = require('../score-engine');
const players = n => Array.from({length:n},(_,i)=>({id:`p${i}`,name:`Jugador ${i+1}`,color:i}));
const make = (mode, count=3, overrides={}) => E.newGame('game',mode,E.MODES[mode].name,players(count),{...E.defaultConfig(mode),...overrides});
const seven = fields => ({...E.SEVEN,...fields});
test('Catán base: poblados, ciudades, cartas y logros suman 13',()=>{
  const g=make('catan');Object.assign(g.stats.p0,{settlements:3,cities:2,vpCards:2,longestRoad:true,largestArmy:true});
  assert.equal(E.total(g,'p0'),13);
});
test('Catán C&C: la ciudad metrópolis vale cuatro puntos, y Mayor Ejército no puntúa',()=>{
  const g=make('catan',3,{citiesKnights:true});Object.assign(g.stats.p0,{settlements:1,cities:1,metropolises:1,largestArmy:true,defender:2,merchant:true});
  assert.equal(E.total(g,'p0'),8);
});
test('Regresión: las metrópolis NO se cuentan dos veces en la fuerza bárbara',()=>{
  const g=make('catan',4,{citiesKnights:true});Object.assign(g.stats.p0,{cities:2,basic:1});Object.assign(g.stats.p1,{cities:2,basic:1});Object.assign(g.stats.p2,{cities:1,metropolises:1});g.stats.p3.basic=1;
  assert.deepEqual(E.defense(g),{attack:5,strength:3,safe:false,affected:['p0','p1']});
});
test('Defensa: igualdad resiste, empate de mayores defensores no concede un ganador único',()=>{
  const g=make('catan',3,{citiesKnights:true});g.stats.p0.cities=2;g.stats.p0.basic=1;g.stats.p1.basic=1;
  assert.deepEqual(E.defense(g),{attack:2,strength:2,safe:true,affected:['p0','p1']});
});
test('Defensa pondera la fuerza, no la cantidad de caballeros',()=>{
  const g=make('catan',3,{citiesKnights:true});g.stats.p0.cities=1;g.stats.p0.basic=2;g.stats.p1.mighty=1;
  assert.equal(E.defense(g).strength,5);assert.deepEqual(E.defense(g).affected,['p1']);
});
test('Catan: opciones desactivadas no contribuyen; ajustes negativos sí',()=>{
  const g=make('catan');Object.assign(g.stats.p0,{harborCaptain:true,scenario:7,merchant:true,defender:2,custom:-3});
  assert.equal(E.total(g,'p0'),-3);g.config.harbor=true;g.config.seafarers=true;assert.equal(E.total(g,'p0'),6);
});
test('Catán valida piezas, tres metrópolis y exclusividad',()=>{
  const g=make('catan');g.stats.p0.cities=1;g.stats.p0.metropolises=2;assert.throws(()=>E.validateGame(g),/incluidas/);
  g.stats.p0.cities=2;g.stats.p1.cities=2;g.stats.p1.metropolises=2;assert.throws(()=>E.validateGame(g),/tres/);
  g.stats.p1.metropolises=0;g.stats.p0.longestRoad=true;g.stats.p1.longestRoad=true;assert.throws(()=>E.validateGame(g),/exclusiva/);
  g.stats.p1.longestRoad=false;g.stats.p0.mighty=3;assert.throws(()=>E.validateGame(g));
});
test('Ciencia: vacío, cuadrados y conjuntos',()=>{
  assert.equal(E.science(seven({})).score,0);
  assert.equal(E.science(seven({scienceTablet:3})).score,9);
  assert.equal(E.science(seven({scienceTablet:1,scienceGear:1,scienceCompass:1})).score,10);
  assert.equal(E.science(seven({scienceTablet:3,scienceGear:2,scienceCompass:1})).score,21);
});
test('Ciencia: el comodín puede completar conjunto o aumentar un cuadrado',()=>{
  assert.equal(E.science(seven({scienceTablet:1,scienceGear:1,scienceWild:1})).score,10);
  assert.equal(E.science(seven({scienceTablet:4,scienceWild:1})).score,25);
});
test('Ciencia: optimización contrastada con asignación recursiva independiente, 625 casos',()=>{
  function brute(counts,wild) {if(!wild)return counts[0]**2+counts[1]**2+counts[2]**2+7*Math.min(...counts);return Math.max(...[0,1,2].map(i=>{const next=[...counts];next[i]++;return brute(next,wild-1);}));}
  for(let a=0;a<5;a++)for(let b=0;b<5;b++)for(let c=0;c<5;c++)for(let w=0;w<5;w++) assert.equal(E.science(seven({scienceTablet:a,scienceGear:b,scienceCompass:c,scienceWild:w})).score,brute([a,b,c],w));
});
test('7 Wonders: cada 3 monedas, derrotas negativas y puntuación completa',()=>{
  const g=make('seven');Object.assign(g.stats.p0,{wonder:7,coins:8,defeat:2,victory1:2,victory3:1,victory5:2,civil:12,commercial:5,guilds:6,scienceTablet:1,scienceGear:1,scienceCompass:1});
  assert.equal(E.total(g,'p0'),55);assert.equal(E.sevenParts(g.stats.p0).Tesorería,2);
  for(const [coins,pv] of [[0,0],[1,0],[2,0],[3,1],[5,1],[6,2]])assert.equal(E.sevenParts(seven({coins})).Tesorería,pv);
});
test('7 Wonders: desempate por monedas; empate real comparte puesto',()=>{
  const g=make('seven');g.stats.p0.civil=10;g.stats.p0.coins=2;g.stats.p1.civil=10;g.stats.p1.coins=1;g.stats.p2.civil=10;g.stats.p2.coins=2;
  const rows=E.ranking(g);assert.deepEqual(rows.map(p=>p.id),['p0','p2','p1']);assert.deepEqual(rows.map(p=>p.rank),[1,1,3]);
});
test('7 Wonders: expansiones, deudas y ajustes',()=>{
  const g=make('seven');Object.assign(g.stats.p0,{leaders:8,cities:5,debt:4,extra:-2});assert.equal(E.total(g,'p0'),7);
});
test('Rondas: positivos, negativos, cero y empate verdadero',()=>{
  const g=make('free');g.rounds=[{id:'r1',scores:{p0:20,p1:0,p2:10}},{id:'r2',scores:{p0:-10,p1:10,p2:0}}];
  assert.deepEqual(E.ranking(g).map(p=>[p.total,p.rank]),[[10,1],[10,1],[10,1]]);
});
test('Carioca: menor gana incluso con puntajes negativos',()=>{
  const g=make('cumulative');g.rounds=[{id:'r1',scores:{p0:0,p1:-10,p2:100}}];assert.equal(E.ranking(g)[0].id,'p1');
});
test('Llegar o superar la meta cierra; no todos los que la cruzan son ganadores',()=>{
  const g=make('limit');g.rounds=[{id:'r1',scores:{p0:110,p1:120,p2:80}}];assert.equal(E.reached(g),true);assert.equal(E.ranking(g)[0].id,'p1');
  g.config.target=121;assert.equal(E.reached(g),false);
});
test('Personalizado: multiplicadores positivos, negativos y cantidades negativas',()=>{
  const g=make('custom',2,{kind:'sheet',categories:[{id:'gems',name:'Gemas',factor:3},{id:'penalty',name:'Penalizaciones',factor:-2}]});g.stats.p0={gems:4,penalty:3};g.stats.p1={gems:-1,penalty:0};
  assert.equal(E.total(g,'p0'),6);assert.equal(E.total(g,'p1'),-3);
});
test('UNO: una mano solo asigna puntos positivos a un ganador',()=>{
  const g=make('uno');g.rounds=[{id:'r1',scores:{p0:30,p1:20,p2:0}}];assert.throws(()=>E.validateGame(g),/una sola/);g.rounds[0].scores.p1=0;assert.doesNotThrow(()=>E.validateGame(g));g.rounds[0].scores.p1=-1;assert.throws(()=>E.validateGame(g));
});
test('Entradas: rechaza vacíos, decimales, exponentes, infinito, valores enormes y objetos',()=>{
  for(const value of ['', '1.5','1e3','Infinity',NaN,Infinity,1.5,1000000,{},[],null,true])assert.throws(()=>E.integer(value));
  for(const value of [0,-50,'12','-12'])assert.equal(E.integer(value),Number(value));
});
test('Importación: normaliza cadenas numéricas antes de sumar',()=>{
  const g=make('free');g.rounds=[{id:'r1',scores:{p0:'12',p1:'3',p2:0}},{id:'r2',scores:{p0:'8',p1:0,p2:0}}];assert.equal(E.total(E.validateGame(g),'p0'),20);
  const s=make('seven');s.stats.p0.civil='12';assert.equal(E.total(E.validateGame(s),'p0'),12);
});
test('Importación: rechaza estructura corrupta, ids peligrosos, estadísticas incompletas y comodines excesivos',()=>{
  assert.throws(()=>E.validateGame({}));
  const g=make('seven');g.stats.p0.scienceWild=21;assert.throws(()=>E.validateGame(g));g.stats.p0.scienceWild=0;delete g.stats.p0.coins;assert.throws(()=>E.validateGame(g));
  const h=make('free');h.players[0].id='__proto__';assert.throws(()=>E.validateGame(h));
});
test('Límites de participantes y reglas personalizadas',()=>{
  assert.throws(()=>make('seven',2));assert.throws(()=>make('seven',8));assert.throws(()=>make('catan',2));assert.throws(()=>make('uno',11));assert.doesNotThrow(()=>make('free',12));
  assert.throws(()=>make('custom',2,{kind:'sheet',categories:[]}));assert.throws(()=>make('limit',2,{target:0}));
});
test('Copia JSON conserva todas las puntuaciones y la clasificación',()=>{
  for(const mode of Object.keys(E.MODES)){const g=make(mode);const restored=E.validateGame(JSON.parse(JSON.stringify(g)));assert.deepEqual(E.ranking(restored),E.ranking(g));}
});

test('Banco de Catán mejora el poblado en una sola acción y respeta las piezas',()=>{
  const g=make('catan');
  assert.throws(()=>E.bankMove(g,'p0','cities'));
  for(let i=0;i<5;i++) E.bankMove(g,'p0','settlements');
  assert.throws(()=>E.bankMove(g,'p0','settlements'));
  E.bankMove(g,'p0','cities');
  assert.equal(E.total(g,'p0'),6);
  assert.equal(g.stats.p0.settlements,4);
  assert.equal(g.stats.p0.cities,1);
  for(let i=0;i<3;i++) E.bankMove(g,'p0','cities');
  assert.throws(()=>E.bankMove(g,'p0','cities'));
  assert.throws(()=>E.bankMove(g,'p0','strong',0));
  assert.throws(()=>E.bankMove(g,'p0','custom'));
  assert.throws(()=>E.bankMove(g,'unknown','settlements'));
  g.finished=true;
  assert.throws(()=>E.bankMove(g,'p0','settlements'));
  assert.throws(()=>E.bankMove(make('seven'),'p0','cities'));
});
test('Banco conserva los escudos de una partida antigua y sincroniza la ficha',()=>{
  let g=make('catan',6,{citiesKnights:true});
  Object.assign(g.stats.p0,{basic:1,strong:2,mighty:1,cities:1,merchant:true});
  g=E.validateGame(g);
  assert.equal(E.knightActive(g.stats.p0,'basic',0),true);
  assert.equal(E.knightActive(g.stats.p0,'basic',1),false);
  E.bankMove(g,'p0','strong',0);
  E.bankMove(g,'p0','mighty',1);
  g=E.validateGame(JSON.parse(JSON.stringify(g)));
  assert.equal(E.knightActive(g.stats.p0,'strong',1),true);
  assert.equal(E.knightActive(g.stats.p0,'strong',0),false);
  assert.equal(E.knightStrength(g.stats.p0),9);
  assert.equal(E.total(g,'p0'),3);
  g.stats.p0.strong=0;
  g=E.validateGame(g);
  assert.equal(E.knightActive(g.stats.p0,'strong',1),false);
  assert.equal(E.defense(g).strength,7);
  assert.throws(()=>E.bankMove(g,'p0','mighty',2));
  assert.throws(()=>E.bankMove(g,'p0','defender',1));
});
test('Banco permite activar y desactivar cualquier escudo sin alterar los demás',()=>{
  const g=make('catan',4,{citiesKnights:true});
  for(const [type,power] of [['basic',1],['strong',2],['mighty',3]]) {
    for(const [slot,expected] of [[1,[false,true]],[0,[true,true]],[1,[true,false]],[0,[false,false]]]){
      E.bankMove(g,'p1',type,slot);
      assert.deepEqual([0,1].map(i=>E.knightActive(g.stats.p1,type,i)),expected);
      assert.equal(E.defense(g).strength,power*expected.filter(Boolean).length);
      assert.equal(E.total(g,'p1'),0);
    }
  }
});
test('Ataque en Banco y Mesa aplica el premio, respeta empates y protege metrópolis',()=>{
  const g=make('catan',3,{citiesKnights:true});
  for(const p of g.players) g.stats[p.id].cities=1;
  g.stats.p0.metropolises=1;
  E.bankMove(g,'p1','mighty',1);
  E.resolveCatanAttack(g);
  assert.equal(g.stats.p1.defender,1);
  assert.equal(E.defense(g).strength,0);
  assert.equal(g.stats.p1.rightKnights,undefined);
  for(const p of g.players) E.bankMove(g,p.id,'basic',1);
  E.resolveCatanAttack(g);
  assert.deepEqual(g.players.map(p=>g.stats[p.id].defender),[0,1,0]);
  E.resolveCatanAttack(g);
  assert.deepEqual(g.players.map(p=>g.stats[p.id].cities),[1,0,0]);
  assert.deepEqual(g.players.map(p=>g.stats[p.id].settlements),[0,1,1]);
  E.resolveCatanAttack(g);
  assert.equal(g.stats.p0.cities,1);
  g.finished=true;
  assert.throws(()=>E.resolveCatanAttack(g));
  assert.throws(()=>E.resolveCatanAttack(make('catan')));
});

test('Inicio según expansión y cantidad de jugadores, sin cambiar partidas en cero',()=>{
  for (const n of [3,4,5,6]) for (const seafarers of [false,true]) for (const citiesKnights of [false,true]) {
    const g=make('catan',n,{seafarers,citiesKnights,standardStart:true,seaMap:'shores'});
    assert.equal(E.suggestedGoal(g.config),seafarers?(citiesKnights?16:14):(citiesKnights?13:10));
    assert.equal(E.defense(g).attack,citiesKnights?n:0);
    for (const p of g.players) assert.equal(E.total(g,p.id),citiesKnights?3:2);
    g.config.standardStart=false;
    assert.equal(E.total(E.validateGame(g),'p0'),citiesKnights?3:2);
  }
  assert.equal(E.total(make('catan',5,{standardStart:false,citiesKnights:true}),'p0'),0);
});
test('Metas para Navegantes en solitario y con Ciudades y Caballeros',()=>{
  for (const [seaMap,score] of Object.entries({shores:14,islands:13,fog:12,desert:14})) {
    assert.equal(E.suggestedGoal({seafarers:true,seaMap}),score);
    assert.equal(E.suggestedGoal({seafarers:true,seaMap,citiesKnights:true}),score+2);
  }
  assert.equal(E.suggestedGoal({seafarers:true,seaMap:'custom'}),null);
});
test('Navegantes, puntos y primer poblado en seis jugadores',()=>{
  const g=make('catan',6,{seafarers:true,citiesKnights:true,standardStart:true,seaMap:'shores'});
  assert.throws(()=>E.seaMove(g,'p5','ship'));
  assert.equal(E.total(g,'p5'),3);
  E.seaMove(g,'p5','landing');
  assert.equal(g.stats.p5.settlements,2);assert.equal(g.stats.p5.scenario,2);
  assert.equal(E.total(g,'p5'),6);
  E.bankMove(g,'p5','cities');assert.equal(E.total(g,'p5'),7);
  E.seaMove(g,'p5','point');assert.equal(E.total(g,'p5'),8);
  assert.equal(E.total(g,'p0'),3);
  const copy=E.validateGame(JSON.parse(JSON.stringify(g)));
  assert.equal(copy.stats.p5.ships,undefined);
  assert.equal(E.total(copy,'p5'),8);
  for (const seaMap of ['fog','custom']) {
    copy.config.seaMap=seaMap;
    const before=E.total(copy,'p5');
    E.seaMove(copy,'p5','landing');
    assert.equal(E.total(copy,'p5'),before+1);
    assert.equal(copy.stats.p5.scenario,3);
  }
  copy.config.seafarers=false;
  assert.throws(()=>E.seaMove(copy,'p5','point'));
});
test('Ascensos y ataque mantienen las fichas contratadas en una partida de seis',()=>{
  const g=make('catan',6,{seafarers:true,citiesKnights:true,standardStart:true,seaMap:'desert'});
  const s=g.stats.p5;
  assert.throws(()=>E.moveKnight(g,'p5',2));
  E.moveKnight(g,'p5',0);
  E.moveKnight(g,'p5',0,true);
  assert.deepEqual(E.knightStates(s),[0,0,1,0,0,0]);
  E.moveKnight(g,'p5',2);
  E.moveKnight(g,'p5',2,true);
  assert.deepEqual(E.knightStates(s),[0,0,0,0,2,0]);
  E.setKnights(s,[1,2,2,1,2,1]);
  assert.throws(()=>E.moveKnight(g,'p5',0,true));
  assert.throws(()=>E.moveKnight(g,'p5',2,true));
  assert.equal(E.defense(g).strength,6);
  g.barbarianSteps=7;
  E.resolveCatanAttack(g);
  assert.equal(s.defender,1);
  assert.equal(g.barbarianSteps,0);
  assert.deepEqual(E.knightStates(E.validateGame(g).stats.p5),[1,1,1,1,1,1]);
  assert.equal(E.defense(g).strength,0);
});
test('Partida anterior conserva valores y permite anotar caballeros inactivos',()=>{
  const g=make('catan',5,{citiesKnights:true,seafarers:true,target:17});
  Object.assign(g.stats.p4,{settlements:3,cities:2,scenario:4,strong:1,rightKnights:['strong']});
  const copy=E.validateGame(JSON.parse(JSON.stringify(g)));
  assert.equal(E.total(copy,'p4'),11);
  assert.equal(copy.config.target,17);
  assert.deepEqual(E.knightStates(copy.stats.p4),[0,0,0,2,0,0]);
  E.moveKnight(copy,'p4',3);
  assert.deepEqual(E.knightStates(copy.stats.p4),[0,0,0,1,0,0]);
  copy.finished=true;
  assert.throws(()=>E.moveKnight(copy,'p4',0));
  assert.throws(()=>E.seaMove(copy,'p4','point'));
});

test('Gran ruta comercial transfiere exactamente 2 PV y permite dejarlos sin titular',()=>{
  const g=make('catan',6,{seafarers:true,standardStart:true});
  E.seaMove(g,'p5','route');
  assert.equal(E.total(g,'p5'),4);
  E.seaMove(g,'p1','point');
  E.seaMove(g,'p1','route');
  assert.equal(E.total(g,'p1'),5);
  assert.equal(E.total(g,'p5'),2);
  assert.deepEqual(g.players.filter(p=>g.stats[p.id].longestRoad).map(p=>p.id),['p1']);
  E.seaMove(g,'p1','route');
  assert.equal(E.total(g,'p1'),3);
  assert.equal(g.players.some(p=>g.stats[p.id].longestRoad),false);
  assert.throws(()=>E.seaMove(g,'missing','route'));
  g.finished=true;
  assert.throws(()=>E.seaMove(g,'p0','route'));
  assert.throws(()=>E.seaMove(make('catan'),'p0','route'));
});
test('Una partida anterior mantiene sus puntos y el titular de la ruta al retirar el contador',()=>{
  const old=make('catan',5,{seafarers:true,citiesKnights:true});
  Object.assign(old.stats.p4,{ships:9,scenario:5,settlements:1,cities:2,longestRoad:true});
  const g=E.validateGame(JSON.parse(JSON.stringify(old)));
  assert.equal(E.total(g,'p4'),12);
  assert.equal(g.stats.p4.longestRoad,true);
  assert.equal(g.stats.p4.scenario,5);
  E.seaMove(g,'p4','point');
  assert.equal(E.total(g,'p4'),13);
  E.seaMove(g,'p0','route');
  assert.equal(E.total(g,'p4'),11);
  assert.equal(E.total(g,'p0'),2);
});
test('Nueva isla aplica la bonificación una sola vez y exige una pieza disponible',()=>{
  for (const seaMap of ['shores','islands','desert','fog','custom',undefined]) {
    const g=make('catan',4,{seafarers:true,seaMap});
    const bonus=['shores','islands','desert'].includes(seaMap)?2:0;
    E.seaMove(g,'p0','landing');
    assert.equal(E.total(g,'p0'),1+bonus);
    assert.equal(g.stats.p0.settlements,1);
    g.stats.p0.settlements=5;
    assert.throws(()=>E.seaMove(g,'p0','landing'));
    assert.equal(g.stats.p0.scenario,bonus);
  }
});

test('Banco y Mesa distinguen las cartas ocultas hasta el cierre',()=>{
  for (const n of [3,4,5,6]) {
    const g=make('catan',n,{standardStart:true,seafarers:true});
    for (let i=0;i<5;i++) E.addCard(g,'p'+(i%n),'vpCards');
    assert.equal(E.cardCount(g),5);
    assert.throws(()=>E.addCard(g,'p1','vpCards'));
    assert.equal(E.visibleTotal(g,'p0'),2);
    assert.ok(E.total(g,'p0')>2);
    g.finished=true;
    assert.equal(E.visibleTotal(g,'p0'),E.total(g,'p0'));
  }
});
test('Imprenta y Constitución son únicas, públicas y distintas de los puntos de isla',()=>{
  const g=make('catan',6,{citiesKnights:true,standardStart:true,seafarers:true,seaMap:'shores'});
  E.addCard(g,'p3','printing');
  assert.throws(()=>E.addCard(g,'p4','printing'));
  assert.throws(()=>E.addCard(g,'p4','vpCards'));
  E.addCard(g,'p3','constitution');
  E.seaMove(g,'p3','landing');
  assert.equal(E.visibleTotal(g,'p3'),8);
  assert.equal(g.stats.p3.scenario,2);
  assert.equal(E.cardCount(g),2);
  const copy=E.validateGame(g);
  copy.stats.p4.progress={printing:true};copy.stats.p4.vpCards=1;
  assert.throws(()=>E.validateGame(copy),/asignada/);
  assert.throws(()=>E.checkChange(g,copy),/cartas/);
});
test('Partidas antiguas conservan cantidades y permiten corregir excesos sin inventar identidades',()=>{
  const g=make('catan',4,{citiesKnights:true,standardStart:true});
  Object.assign(g.stats.p2,{metropolises:1,vpCards:1});
  assert.equal(E.total(E.validateGame(g),'p2'),6);
  assert.throws(()=>E.addCard(g,'p3','printing'),/Identifica/);
  assert.throws(()=>E.metropolis(g,'p1','politics'),/Identifica/);
  g.stats.p2.vpCards=6;
  const fixed=E.validateGame(g);fixed.stats.p2.vpCards=1;
  E.checkChange(g,fixed);
  assert.throws(()=>E.checkChange(fixed,g));
});
test('Metrópolis por área, protección, transferencia y control permanente',()=>{
  const g=make('catan',5,{citiesKnights:true,standardStart:true});
  E.metropolis(g,'p0','science');
  assert.equal(E.total(g,'p0'),5);
  assert.equal(E.defense(g).attack,5);
  assert.ok(!E.defense(g).affected.includes('p0'));
  assert.throws(()=>E.metropolis(g,'p0','trade'));
  E.metropolis(g,'p4','science');
  assert.equal(E.total(g,'p0'),3);
  assert.equal(E.total(g,'p4'),5);
  assert.equal(g.stats.p4.metro.science,5);
  assert.throws(()=>E.metropolis(g,'p0','science'),/nivel 5/);
  E.bankMove(g,'p4','cities');
  E.metropolis(g,'p4','politics');
  E.metropolis(g,'p4','politics');
  assert.equal(E.total(g,'p4'),8);
  assert.equal(E.validateGame(g).stats.p4.metropolises,2);
  assert.equal(E.defense(g).attack,6);
  E.resolveCatanAttack(g);
  assert.equal(g.stats.p4.cities,2);
});
test('Logros se transfieren y solo se ofrecen cuando corresponde',()=>{
  for(const citiesKnights of [false,true]) {
    const g=make('catan',6,{citiesKnights,harbor:true});
    for(const [k,pv] of [['longestRoad',2],['harborCaptain',2],citiesKnights?['merchant',1]:['largestArmy',2]]) {
      E.claim(g,'p1',k);E.claim(g,'p5',k);
      assert.equal(E.total(g,'p1'),0);assert.equal(E.total(g,'p5'),pv);
      E.claim(g,'p5',k);assert.equal(E.total(g,'p5'),0);
    }
    assert.throws(()=>E.claim(g,'p1',citiesKnights?'largestArmy':'merchant'));
    g.finished=true;
    assert.throws(()=>E.claim(g,'p2','longestRoad'));
  }
});
test('El barco se detiene, resuelve la defensa sin ciudades y reinicia el recorrido',()=>{
  const g=make('catan',4,{citiesKnights:true});
  E.setKnights(g.stats.p2,[0,2,0,0,0,0]);
  for(let i=0;i<7;i++) E.advanceBarbarians(g);
  assert.throws(()=>E.advanceBarbarians(g));
  assert.equal(g.barbarianSteps,7);
  E.resolveCatanAttack(g);
  assert.equal(g.attacks,1);
  assert.equal(g.barbarianSteps,0);
  assert.equal(g.stats.p2.defender,1);
  assert.deepEqual(E.knightStates(g.stats.p2),[0,1,0,0,0,0]);
  assert.throws(()=>E.advanceBarbarians(make('catan')));
});
test('El saqueo con cinco poblados deja una ciudad tumbada, recuperable sin sumar dos veces',()=>{
  const g=make('catan',3,{citiesKnights:true});
  Object.assign(g.stats.p0,{cities:1,settlements:5});
  const before=E.clone(g);
  E.resolveCatanAttack(g);E.checkChange(before,g);
  assert.equal(E.total(g,'p0'),6);assert.equal(g.stats.p0.settlements,6);
  assert.throws(()=>E.bankMove(g,'p0','settlements'));
  E.bankMove(g,'p0','cities');assert.equal(E.total(g,'p0'),7);
  const invalid=E.clone(g);invalid.stats.p0.settlements++;
  assert.throws(()=>E.checkChange(g,invalid));
});
test('Nuevo mundo y Capitán del puerto ajustan las metas sin modificar escenarios manuales',()=>{
  assert.equal(E.suggestedGoal({harbor:true}),11);
  assert.equal(E.suggestedGoal({seafarers:true,seaMap:'custom',harbor:true}),null);
  const g=make('catan',6,{seafarers:true,seaMap:'world',citiesKnights:true,harbor:true});
  assert.equal(E.suggestedGoal(g.config),15);
  E.seaMove(g,'p1','landing');assert.equal(E.total(g,'p1'),2);
  assert.equal(g.stats.p1.scenario,1);
});

test('En Banco se conserva el escudo elegido al ascender, con su estado y tras recargar',()=>{
  for (const from of [0,1,2,3]) for(const state of [1,2]) for (const side of [0,1]) {
    const g=make('catan',6,{citiesKnights:true,standardStart:true});
    const dest=2*(Math.floor(from/2)+1)+side;
    const slots=[0,0,0,0,0,0];
    slots[from]=state;
    E.setKnights(g.stats.p5,slots);
    E.moveKnight(g,'p5',from,true,String(dest));
    slots[from]=0;
    slots[dest]=state;
    const loaded=E.validateGame(JSON.parse(JSON.stringify(g)));
    assert.deepEqual(E.knightStates(loaded.stats.p5),slots);
  }
});
test('Un destino ocupado o de otro rango deja las dos fichas intactas',()=>{
  const g=make('catan',6,{citiesKnights:true});
  const slots=[2,0,0,1,0,0];
  E.setKnights(g.stats.p0,slots);
  for(const dest of [1,3,4,5,6,-1]){
    assert.throws(()=>E.moveKnight(g,'p0',0,true,dest));
    assert.deepEqual(E.knightStates(g.stats.p0),slots);
  }
  E.moveKnight(g,'p0',0,true);
  assert.deepEqual(E.knightStates(g.stats.p0),[0,0,2,1,0,0]);
});
