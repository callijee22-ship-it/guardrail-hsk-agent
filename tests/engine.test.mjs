import test from 'node:test';import assert from 'node:assert/strict';
import {DEFAULT_POLICY,evaluateIntent,PaperBroker,makeScenario,trainModel,validatePolicy} from '../src/engine.mjs';
const now=1800000000000;
const intent={side:'BUY',amountCents:2000,confidence:0.9};
const account={paused:false,spentCents:0,reservedCents:0,drawdownBps:0,lastTradeAt:null};
const evaluate=(q={},a={},i={})=>evaluateIntent({intent:{...intent,...i},quote:{...makeScenario('normal',now).quote,...q},policy:DEFAULT_POLICY,account:{...account,...a},now});
test('valid bounded order passes all checks',()=>assert.equal(evaluate().approved,true));
for(const [name,q,a,i] of [
  ['wrong chain',{chainId:1},{},{}],['wrong pair',{pair:'SCAM/USDC'},{},{}],
  ['stale quote',{timestamp:now-30001},{},{}],['future quote',{timestamp:now+1},{},{}],
  ['slippage',{slippageBps:101},{},{}],['negative slippage',{slippageBps:-1},{},{}],
  ['daily budget',{}, {spentCents:9000},{}],['reserved budget',{}, {reservedCents:9000},{}],
  ['drawdown',{}, {drawdownBps:500},{}],['paused',{}, {paused:true},{}],
  ['cooldown',{}, {lastTradeAt:now-1},{}],['bad amount',{}, {},{amountCents:NaN}],
  ['negative amount',{}, {},{amountCents:-1}],['oversize amount',{}, {},{amountCents:2001}],
  ['low confidence',{}, {},{confidence:0.2}],['nonfinite confidence',{}, {},{confidence:NaN}],
  ['invalid price',{price:0},{},{}],['unsupported side',{}, {},{side:'SELL'}],
])test(`reject ${name}`,()=>assert.equal(evaluate(q,a,i).approved,false));
test('idempotency: executing the same order twice fills once',()=>{const b=new PaperBroker();b.prepare('same',intent,makeScenario('normal',now).quote,now);b.execute('same',now);b.execute('same',now);assert.equal(b.account.spentCents,2000);assert.equal(b.orders.size,1);});
test('pending reservations prevent concurrent overspend',()=>{const b=new PaperBroker({...DEFAULT_POLICY,budgetCents:3000});assert.equal(b.prepare('a',intent,makeScenario('normal',now).quote,now).state,'reserved');assert.equal(b.prepare('b',intent,makeScenario('normal',now).quote,now).state,'blocked');b.cancel('a');assert.equal(b.account.reservedCents,0);});
test('execution rechecks quote expiry and releases reservation',()=>{const b=new PaperBroker();b.prepare('a',intent,makeScenario('normal',now).quote,now);assert.equal(b.execute('a',now+30001).state,'blocked');assert.equal(b.account.spentCents,0);assert.equal(b.account.reservedCents,0);});
test('pause after preparation blocks execution',()=>{const b=new PaperBroker();b.prepare('a',intent,makeScenario('normal',now).quote,now);b.account.paused=true;assert.equal(b.execute('a',now).state,'blocked');});
test('model is deterministic and distinguishes synthetic trends',()=>{const m=trainModel();assert.deepEqual(m.weights,trainModel().weights);const up=makeScenario('normal',now).prices;assert.equal(m.predict(up).side,'BUY');assert.equal(m.predict([...up].reverse()).side,'HOLD');assert.ok(m.predict(up).confidence>m.predict([...up].reverse()).confidence);assert.equal(m.training,'synthetic');});
test('invalid policy fails closed',()=>assert.throws(()=>validatePolicy({...DEFAULT_POLICY,perTradeCents:Infinity})));
