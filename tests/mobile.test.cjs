const test=require('node:test'),assert=require('node:assert/strict'),E=require('../score-engine');
function match(mode,n=3){
  return E.newGame('game',mode,'Prueba',Array.from({length:n},(_,color)=>({id:'p'+color,name:'Nombre '+color,color})),E.defaultConfig(mode))
}
test('UNO conserva manos posteriores a una corrección, sin sumarlas',()=>{
 const g=match('uno',2);
 for(const [a,b] of [[250,0],[240,0],[0,270],[0,250]])E.appendRound(g,'h'+g.rounds.length,{p0:a,p1:b});
 assert.equal(E.total(g,'p1'),520);
 g.rounds[1].scores.p0=250;
 assert.equal(E.scoringCount(g),2);
 assert.equal(E.total(g,'p0'),500);assert.equal(E.total(g,'p1'),0);
 assert.equal(E.ranking(g)[0].id,'p0');
 const copy=E.validateGame(g);assert.equal(copy.rounds.length,4);
 copy.rounds[1].scores.p0=240;assert.equal(E.ranking(copy)[0].id,'p1');
});
test('UNO descarta borradores posteriores cuando la partida ya tiene ganador',()=>{
 const g=match('uno',2);E.appendRound(g,'round',{p0:500,p1:0});g.draft={p1:'12'};
 assert.deepEqual(E.validateGame(g).draft,{});
});
test('Catán da prioridad al ganador confirmado sin alterar el orden de asientos',()=>{
 const g=match('catan',6);g.stats.p0.custom=g.stats.p2.custom=16;
 assert.equal(E.ranking(g)[1].rank,1);
 g.winnerId='p2';g.finished=true;
 assert.deepEqual(E.ranking(g).slice(0,2).map(p=>[p.id,p.rank,p.total]),[['p2',1,16],['p0',2,16]]);
 assert.equal(g.players[0].id,'p0')
});
test('Una partida antigua admite el historial y la duración al actualizar',()=>{
 const g=match('seven');delete g.moves;delete g.playMs;
 const saved=E.validateGame(g);assert.deepEqual(saved.moves,[]);assert.equal(saved.playMs,0);
 saved.moves=Array.from({length:92},(_,i)=>String(i));
 assert.equal(E.validateGame(saved).moves[0],'12')
});
