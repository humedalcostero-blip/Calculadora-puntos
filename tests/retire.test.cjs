const test=require('node:test'),assert=require('node:assert/strict'),E=require('../score-engine');
const setup=()=>E.newGame('game','catan','Partida',Array.from({length:6},(_,i)=>({name:'Jugador '+i,id:'p'+i,color:i})),{...E.defaultConfig('catan'),target:16,seafarers:true,citiesKnights:true,standardStart:true,seaMap:'shores'});
test('Retirar una ficha de cualquiera de las seis posiciones conserva las otras cinco y sus puntos',()=>{
 for(let code=0;code<729;code++){
  const states=Array.from({length:6},(_,i)=>Math.floor(code/(3**i))%3);
  const g=setup();E.setKnights(g.stats.p0,states);
  for(const [i,v] of states.entries()){
   if(!v)continue;
   const n=E.clone(g),before=E.defense(g).strength;
   E.retireKnight(n,'p0',i);
   const expected=states.slice();expected[i]=0;
   const saved=E.validateGame(n);
   assert.deepEqual(E.knightStates(saved.stats.p0),expected);
   assert.equal(E.total(saved,'p0'),3);
   assert.equal(E.defense(saved).strength,before-(v===2?Math.floor(i/2)+1:0));
  }
 }
});
test('Desertor conserva nivel y estado, también en la segunda posición y sin otros efectos',()=>{
 for(const rank of [1,2,3])for(const state of [1,2]){
  const g=setup(),a=[0,0,0,0,0,0],b=a.slice(),slot=2*rank-1;
  a[slot]=state;b[slot-1]=2;
  E.setKnights(g.stats.p0,a);E.setKnights(g.stats.p5,b);
  const before=E.defense(g).strength;
  const r=E.retireKnight(g,'p0',slot,'deserter','p5');
  assert.equal(r.destination,slot);b[slot]=state;a[slot]=0;
  assert.deepEqual(E.knightStates(g.stats.p0),a);assert.deepEqual(E.knightStates(g.stats.p5),b);
  assert.equal(E.defense(g).strength,before);
 }
});
test('Desertor sin repuesto retira la pieza sin crear una tercera',()=>{
 const g=setup();E.setKnights(g.stats.p0,[0,0,2,0,0,0]);E.setKnights(g.stats.p1,[0,0,1,2,0,0]);
 const old=E.clone(g);assert.throws(()=>E.retireKnight(g,'p0',2,'deserter','p1'));assert.deepEqual(g,old);
 E.retireKnight(g,'p0',2,'deserter');assert.equal(E.defense(g).strength,2);
 assert.deepEqual(E.knightStates(g.stats.p1),[0,0,1,2,0,0]);
});
test('Desplazamiento sin salida desactiva solo al atacante mayor',()=>{
 const g=setup();E.setKnights(g.stats.p0,[0,0,1,0,0,0]);E.setKnights(g.stats.p1,[0,0,2,0,1,2]);
 for(const k of [0,2,4])assert.throws(()=>E.retireKnight(g,'p0',2,'displaced','p1',k));
 E.retireKnight(g,'p0',2,'displaced','p1',5);
 assert.deepEqual(E.knightStates(g.stats.p0),[0,0,0,0,0,0]);
 assert.deepEqual(E.knightStates(g.stats.p1),[0,0,2,0,1,1]);
});
test('No permite retirar durante un ataque, sin expansión, tras finalizar ni desde la reserva',()=>{
 const g=setup();E.moveKnight(g,'p0',1);
 for(const change of [n=>n.barbarianSteps=7,n=>n.config.citiesKnights=false,n=>n.finished=true]){
  const n=E.clone(g);change(n);assert.throws(()=>E.retireKnight(n,'p0',1));
 }
 for(const args of [[0],[6],[-1],[1,'deserter','p0'],[1,'deserter','absent'],[1,'invalid']]){
  const old=E.clone(g);assert.throws(()=>E.retireKnight(g,'p0',...args));assert.deepEqual(g,old)
 }
 E.retireKnight(g,'p0',1);E.moveKnight(g,'p0',1);assert.equal(E.knightStates(g.stats.p0)[1],1);
});
