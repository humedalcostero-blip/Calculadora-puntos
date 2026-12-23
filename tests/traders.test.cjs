const {test}=require('node:test');
const assert=require('node:assert/strict');
const E=require('../score-engine');
function game(tradeMap,n=4,extra={}){
  const c={...E.defaultConfig('catan'),standardStart:true,tradeMap,...extra};
  c.target=E.suggestedGoal(c)??18;
  return E.newGame('demo','catan','Catán',Array.from({length:n},(_,i)=>({id:'p'+i,name:'J'+i,color:i})),c);
}
const move=(g,key,id='p0')=>E.tradeMove(g,id,key);
const total=(g,id='p0')=>E.total(g,id);
for(const n of [3,4,5,6])for(const [k,target,ck] of [['cargo',13,15],['rivers',10,13],['caravan',12,15],['fishing',10,13],['invasion',12,13]]){
  test(k+' · inicio, meta, turnos y respaldo para '+n,()=>{
    const g=game(k,n);
    assert.equal(g.seat,n>=5?0:undefined);
    assert.equal(g.config.target,target);
    assert.equal(game(k,n,{citiesKnights:true}).config.target,ck);
    assert.equal(total(g),k==='rivers'?0:['cargo','invasion'].includes(k)?3:2);
    assert.deepEqual(E.validateGame(JSON.parse(JSON.stringify(g))),g);
  });
}
test('Entregas y mejoras incluyen oro y un único bono final',()=>{
  const g=game('cargo');
  assert.equal(E.cardLimit(g),3);
  assert.throws(()=>E.claim(g,'p0','longestRoad'));
  for(let i=0;i<4;i++){move(g,'deliver');move(g,'upgrade');}
  assert.equal(total(g),8);
  move(g,'deliver');assert.equal(g.stats.p0.gold,20);assert.equal(total(g),9);
  assert.throws(()=>move(g,'upgrade'));
  E.claim(g,'p0','largestArmy');assert.equal(total(g),11);
  E.addCard(g,'p0','vpCards');assert.equal(total(g),12);assert.equal(E.visibleTotal(g,'p0'),11);
  move(g,'deliver');assert.ok(E.reached(g));
});
test('Comerciantes y Mercader de progreso se suman por separado',()=>{
  const g=game('cargo',6,{citiesKnights:true});
  E.claim(g,'p1','merchant'); move(g,'deliver','p1');
  assert.equal(total(g,'p1'),5);assert.equal(E.cardLimit(g),2);
  E.advanceBarbarians(g);assert.equal(g.barbarianSteps,1);
});
test('Las fichas de mercancía son compartidas',()=>{
  for(const n of [4,6]){
    const g=game('cargo',n);
    for(let i=0;i<9*n;i++)move(g,'deliver','p'+(i%n));
    assert.throws(()=>move(g,'deliver'));assert.equal(g.stats.p0.gold,14);
  }
});
test('Ríos actualiza a toda la mesa en los empates y limita los puentes',()=>{
  const g=game('rivers',5);
  move(g,'bridge');assert.equal(total(g),3);assert.equal(total(g,'p1'),0);
  move(g,'bridge','p1');assert.equal(total(g),2);assert.equal(total(g,'p1'),2);
  move(g,'spend');assert.equal(total(g,'p1'),3);assert.equal(total(g),2);
  move(g,'bridge');move(g,'bridge');assert.throws(()=>move(g,'bridge'));
  assert.equal(g.stats.p0.gold,8);assert.throws(()=>move(g,'spend','p2'));
});
test('La bota modifica la meta y su traspaso ignora cartas ocultas',()=>{
  const g=game('fishing');
  move(g,'boot');g.stats.p0.custom=8;
  assert.equal(E.goalFor(g,'p0'),11);assert.equal(E.reached(g),false);
  g.stats.p1.custom=7;E.addCard(g,'p1','vpCards');
  assert.throws(()=>move(g,'boot','p1'));assert.ok(g.stats.p0.boot);
  g.stats.p1.custom++;move(g,'boot','p1');assert.equal(E.goalFor(g,'p0'),10);
  assert.ok(E.reached(g));g.stats.p0.boot=true;assert.throws(()=>E.validateGame(g));
  const ck=game('fishing',5,{citiesKnights:true,bootDelta:-1});move(ck,'boot');
  assert.equal(E.goalFor(ck,'p0'),12);
});
test('Una ciudad conserva el punto de caravana y no permite duplicar edificios',()=>{
  const g=game('caravan');
  move(g,'link');move(g,'link');assert.throws(()=>move(g,'link'));
  E.bankMove(g,'p0','cities');assert.equal(total(g),5);
  move(g,'unlink');assert.equal(total(g),4);g.stats.p0.linked=3;
  assert.throws(()=>E.validateGame(g));
});
test('La conquista es reversible y los prisioneros cuentan por parejas',()=>{
  const g=game('invasion',6);move(g,'town');move(g,'city');assert.equal(total(g),0);
  assert.throws(()=>E.bankMove(g,'p0','cities'));assert.throws(()=>E.claim(g,'p0','largestArmy'));
  assert.throws(()=>E.addCard(g,'p0','vpCards'));
  move(g,'capture');assert.equal(total(g),0);move(g,'capture');assert.equal(total(g),1);
  move(g,'freeCity');move(g,'freeTown');assert.equal(total(g),4);
});
test('Ataque con Caballeros protege metrópolis, usa tres prisioneros y omite flota',()=>{
  const g=game('invasion',6,{citiesKnights:true});move(g,'city');
  assert.throws(()=>E.metropolis(g,'p0','trade'));move(g,'freeCity');
  E.metropolis(g,'p0','trade');assert.throws(()=>move(g,'city'));
  move(g,'capture');move(g,'capture');assert.equal(total(g),5);
  move(g,'capture');assert.equal(total(g),6);assert.throws(()=>E.advanceBarbarians(g));
  assert.throws(()=>E.resolveCatanAttack(g));
});
test('Navegantes respeta metas, exclusiones y configuraciones manuales',()=>{
  const sea={seafarers:true,seaMap:'shores'};
  assert.equal(game('cargo',3,sea).config.target,17);
  assert.equal(game('caravan',4,sea).config.target,16);
  assert.throws(()=>game('cargo',4,{...sea,seaMap:'islands'}));
  assert.throws(()=>game('invasion',4,{...sea,seaMap:'fog'}));
  assert.throws(()=>game('caravan',4,{...sea,seaMap:'fog'}));
  const g=game('cargo',6,{...sea,citiesKnights:true});
  assert.equal(E.suggestedGoal(g.config),null);E.seaMove(g,'p0','landing');
  assert.equal(total(g),6);assert.throws(()=>E.seaMove(g,'p0','route'));
});
test('Respaldo anterior conserva puntos y las partidas nuevas validan valores',()=>{
  const g=game(undefined);assert.equal(total(g),2);
  assert.throws(()=>game('__proto__'));const c=game('cargo');c.stats.p0.wagon=5;
  assert.throws(()=>E.validateGame(c));assert.equal(game('cargo',3,{standardStart:false}).stats.p0.gold,0);
});

test('Los cinco niveles muestran PM, tirada mínima y oro correctos',()=>{
  assert.deepEqual([0,1,2,3,4].map(wagon=>Object.values(E.wagonInfo({wagon}))),
    [[4,null,1],[5,6,2],[6,5,3],[7,4,4],[7,3,5]]);
});
for(const n of [3,4,5,6]){
  test('Peaje conserva el oro y los puntos con '+n+' personas',()=>{
    const g=game('cargo',n),id='p'+(n-1);
    E.payToll(g,id,'p0');E.payToll(g,id,'p0',4);
    assert.equal(g.stats[id].gold,0);assert.equal(g.stats.p0.gold,10);
    assert.equal(total(g),3);assert.equal(total(g,id),3);
    const original=E.clone(g);
    for(const args of [[id,'p0'],['p0','p0'],['p0','p1',-1],['p0',id,1.5],['p0','bad']]){
      assert.throws(()=>E.payToll(g,...args));assert.deepEqual(g,original);
    }
    assert.deepEqual(E.validateGame(g),g);
  });
}
test('No se permiten peajes fuera de Carromatos ni en partidas terminadas',()=>{
  assert.throws(()=>E.payToll(game('rivers'),'p0','p1'));
  const g=game('cargo');g.finished=true;
  assert.throws(()=>E.payToll(g,'p0','p1'));
  assert.throws(()=>E.placeRoadBarbarian(g,0,'T9'));
  assert.throws(()=>E.playKnightCard(g,'p0'));
});
test('Mayor ejército se obtiene con 3 cartas, se conserva en empate y se traspasa al superar',()=>{
  const g=game('cargo',6);
  for(let i=0;i<2;i++)E.playKnightCard(g,'p0');
  assert.equal(total(g),3);E.playKnightCard(g,'p0');assert.equal(total(g),5);
  for(let i=0;i<3;i++)E.playKnightCard(g,'p5');
  assert.equal(total(g),5);assert.equal(total(g,'p5'),3);
  E.playKnightCard(g,'p5');assert.equal(total(g),3);assert.equal(total(g,'p5'),5);
  assert.throws(()=>E.claim(g,'p0','largestArmy'));
  g.stats.p5.playedKnights=1;E.resolveArmy(g);assert.equal(total(g),5);
  g.stats.p0.playedKnights=2;E.resolveArmy(g);assert.equal(total(g),3);
});
test('Una partida anterior conserva el título manual hasta anotar las cartas reales',()=>{
  const g=game('cargo');g.stats.p2.largestArmy=true;
  const restored=E.validateGame(g);assert.equal(total(restored,'p2'),5);
  assert.throws(()=>E.playKnightCard(restored,'p1'));assert.equal(total(restored,'p2'),5);
  restored.stats.p2.playedKnights=4;
  E.playKnightCard(restored,'p1');assert.equal(total(restored,'p2'),5);
});
test('Las tres posiciones no aceptan repeticiones, incluso con espacios y mayúsculas',()=>{
  const g=game('cargo');
  for(const [i,text] of ['T1','Tramo norte','5 y 8'].entries())E.placeRoadBarbarian(g,i,text);
  const before=E.clone(g);
  for(const [i,text] of [[2,'  TRAMO   norte '],[3,'T2'],[0,'x'.repeat(33)],[0,null]]){
    assert.throws(()=>E.placeRoadBarbarian(g,i,text));assert.deepEqual(g,before);
  }
  E.placeRoadBarbarian(g,0,'T2',{reason:'seven'});
  assert.deepEqual(E.roadPositions(E.validateGame(g)),['T2','Tramo norte','5 y 8']);
  E.placeRoadBarbarian(g,1,'');assert.equal(E.roadPositions(g)[1],'');
  for(const invalid of [['T1','T1',''],[],[1,'',''],['','']]){
    g.roadBarbarians=invalid;assert.throws(()=>E.validateGame(g));
  }
});
test('Una carta y el cambio de posición se aplican juntos',()=>{
  const g=game('cargo');E.placeRoadBarbarian(g,0,'T2');E.placeRoadBarbarian(g,1,'T1');
  const card={reason:'card',id:'p0'};
  for(const invalid of ['T1','T2',''])assert.throws(()=>E.placeRoadBarbarian(g,0,invalid,card));
  assert.equal(g.stats.p0.playedKnights,undefined);
  E.placeRoadBarbarian(g,0,'T3',card);
  assert.equal(g.stats.p0.playedKnights,1);assert.equal(g.roadBarbarians[0],'T3');
});
test('Solo un caballero activo expulsa y su acción no afecta a la flota',()=>{
  const g=game('cargo',6,{citiesKnights:true});
  E.setKnights(g.stats.p1,[0,2,0,0,0,0]);E.advanceBarbarians(g);
  assert.throws(()=>E.playKnightCard(g,'p1'));
  const use={reason:'knight',id:'p1',knight:1};
  E.placeRoadBarbarian(g,0,'T3');
  assert.throws(()=>E.placeRoadBarbarian(g,2,'T3',use));assert.equal(E.defense(g).strength,1);
  E.placeRoadBarbarian(g,2,'T7',use);
  assert.equal(g.barbarianSteps,1);assert.equal(E.defense(g).strength,0);
  assert.equal(E.knightStates(g.stats.p1)[1],1);
  assert.throws(()=>E.placeRoadBarbarian(g,2,'T8',use));
});
test('Expulsión verifica cada resultado y respeta el tramo previo si el dado falla',()=>{
  for(let wagon=0;wagon<5;wagon++)for(let die=1;die<=6;die++){
    const g=game('cargo');g.stats.p0.wagon=wagon;
    E.placeRoadBarbarian(g,0,'T3');
    const move=()=>E.placeRoadBarbarian(g,0,'T4',{reason:'wagon',id:'p0',die});
    if(die>=7-wagon){move();assert.equal(g.roadBarbarians[0],'T4')}
    else{assert.throws(move);assert.equal(g.roadBarbarians[0],'T3')}
  }
});
