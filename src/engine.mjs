export const DEFAULT_POLICY = Object.freeze({
  budgetCents: 10000, perTradeCents: 2000, maxSlippageBps: 100,
  maxDrawdownBps: 500, maxQuoteAgeMs: 30000, minConfidence: 0.65,
  cooldownMs: 60000, allowedPair: 'HSK/USDC', chainId: 177,
});

export function validatePolicy(p) {
  const limits = {budgetCents:[1,100000000], perTradeCents:[1,100000000], maxSlippageBps:[0,1000], maxDrawdownBps:[1,10000], maxQuoteAgeMs:[1,300000], cooldownMs:[0,86400000]};
  for (const [key,[min,max]] of Object.entries(limits)) if (!Number.isSafeInteger(p[key]) || p[key]<min || p[key]>max) throw new Error(`Invalid policy: ${key}`);
  if (p.perTradeCents > p.budgetCents || !Number.isFinite(p.minConfidence) || p.minConfidence<0 || p.minConfidence>1 || p.chainId!==177 || p.allowedPair!=='HSK/USDC') throw new Error('Invalid policy bounds');
  return Object.freeze({...p});
}

export function evaluateIntent({intent, quote, policy, account, now=Date.now()}) {
  validatePolicy(policy);
  const checks=[];
  const check=(id,ok,message)=>checks.push({id,ok:Boolean(ok),message});
  check('active',account.paused===false,'에이전트 실행 허용');
  check('side',intent.side==='BUY','지원 주문: 현물 매수');
  check('chain',quote.chainId===policy.chainId,'HSK Chain · 177');
  check('pair',quote.pair===policy.allowedPair,'허용된 자산 쌍');
  check('amount',Number.isSafeInteger(intent.amountCents)&&intent.amountCents>0&&intent.amountCents<=policy.perTradeCents,'주문당 한도');
  check('budget',Number.isSafeInteger(account.spentCents)&&account.spentCents>=0&&Number.isSafeInteger(account.reservedCents)&&account.reservedCents>=0&&account.spentCents+account.reservedCents+intent.amountCents<=policy.budgetCents,'누적 예산과 예약 금액');
  check('slippage',Number.isSafeInteger(quote.slippageBps)&&quote.slippageBps>=0&&quote.slippageBps<=policy.maxSlippageBps,'최대 슬리피지');
  check('freshness',Number.isSafeInteger(quote.timestamp)&&Number.isSafeInteger(now)&&now>=quote.timestamp&&now-quote.timestamp<=policy.maxQuoteAgeMs,'시세 유효시간');
  check('drawdown',Number.isSafeInteger(account.drawdownBps)&&account.drawdownBps>=0&&account.drawdownBps<policy.maxDrawdownBps,'낙폭 중단 기준');
  check('confidence',Number.isFinite(intent.confidence)&&intent.confidence>=policy.minConfidence&&intent.confidence<=1,'모델 신뢰도 하한');
  check('cooldown',account.lastTradeAt===null||(Number.isSafeInteger(account.lastTradeAt)&&now>=account.lastTradeAt&&now-account.lastTradeAt>=policy.cooldownMs),'주문 간 대기시간');
  check('price',Number.isFinite(quote.price)&&quote.price>0,'유효한 양수 가격');
  const approved=checks.every(x=>x.ok);
  return {approved,checks,reasons:checks.filter(x=>!x.ok).map(x=>x.message)};
}

// Reservations prevent two approved concurrent intents from spending the same budget.
export class PaperBroker {
  constructor(policy=DEFAULT_POLICY) { this.policy=validatePolicy(policy); this.reset(); }
  reset() {this.account={spentCents:0,reservedCents:0,drawdownBps:0,lastTradeAt:null,paused:false};this.orders=new Map();this.position=0;}
  prepare(id,intent,quote,now=Date.now()) {
    if(this.orders.has(id)) return this.orders.get(id);
    const result=evaluateIntent({intent,quote,policy:this.policy,account:this.account,now});
    const order={id,intent:{...intent},quote:{...quote},result,state:result.approved?'reserved':'blocked',createdAt:now};
    if(result.approved)this.account.reservedCents+=intent.amountCents;
    this.orders.set(id,order);return order;
  }
  execute(id,now=Date.now()) {
    const order=this.orders.get(id);if(!order)throw new Error('Unknown order');
    if(order.state==='filled')return order;
    if(order.state!=='reserved')throw new Error('Order is not executable');
    const account={...this.account,reservedCents:this.account.reservedCents-order.intent.amountCents};
    const result=evaluateIntent({intent:order.intent,quote:order.quote,policy:this.policy,account,now});
    this.account.reservedCents-=order.intent.amountCents;
    order.result=result;
    if(!result.approved){order.state='blocked';return order;}
    this.account.spentCents+=order.intent.amountCents;this.account.lastTradeAt=now;
    const units=(order.intent.amountCents/100)/order.quote.price;
    this.position+=units;order.state='filled';order.units=units;order.filledAt=now;
    // This is paper execution. It never creates a transaction hash.
    return order;
  }
  cancel(id) {const o=this.orders.get(id);if(o?.state==='reserved'){this.account.reservedCents-=o.intent.amountCents;o.state='cancelled';}}
}

export function features(prices) {
  if(!Array.isArray(prices)||prices.length<12||prices.some(x=>!Number.isFinite(x)||x<=0))throw new Error('Need at least 12 positive prices');
  const p=prices.slice(-24),last=p.at(-1),recent=p.slice(-5).reduce((a,b)=>a+b,0)/5,avg=p.reduce((a,b)=>a+b,0)/p.length;
  const returns=p.slice(1).map((x,i)=>(x-p[i])/p[i]);
  const mean=returns.reduce((a,b)=>a+b,0)/returns.length;
  const volatility=Math.sqrt(returns.reduce((a,b)=>a+(b-mean)**2,0)/returns.length);
  return [Math.max(-3,Math.min(3,(last/avg-1)*50)),Math.max(-3,Math.min(3,(recent/avg-1)*50)),Math.min(3,volatility*100)];
}

// A tiny locally trained logistic model. Synthetic labels are an educational
// trend-following heuristic, not validated financial ground truth.
export function trainModel() {
  let seed=712;const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const samples=Array.from({length:360},()=>{const x=[random()*6-3,random()*6-3,random()*3];return {x,y:x[0]>0.15&&x[1]>0&&x[2]<1.25?1:0};});
  const w=[0,0,0];let bias=0;
  const sigmoid=z=>1/(1+Math.exp(-z));
  for(let epoch=0;epoch<300;epoch++)for(const {x,y} of samples){const error=sigmoid(bias+w.reduce((s,v,i)=>s+v*x[i],0))-y;for(let i=0;i<3;i++)w[i]-=0.012*(error*x[i]+0.002*w[i]);bias-=0.012*error;}
  return {weights:w,bias,training:'synthetic',sampleCount:samples.length,predict(prices){const x=features(prices);const confidence=sigmoid(bias+w.reduce((s,v,i)=>s+v*x[i],0));return {side:confidence>=0.65?'BUY':'HOLD',confidence,features:x,explanation:confidence>=0.65?'상승 추세와 낮은 변동성 패턴을 감지했습니다. 위험 검사를 통과한 경우에만 모의 주문을 준비합니다.':'학습한 진입 패턴의 확률이 기준보다 낮아 관찰합니다.'};}};
}

export function makeScenario(kind='normal',now=Date.now()) {
  const prices=Array.from({length:36},(_,i)=>0.465+i*0.0014+Math.sin(i*0.8)*0.00015);
  const quote={chainId:177,pair:'HSK/USDC',price:prices.at(-1),slippageBps:35,timestamp:now,source:'fixture'};
  if(kind==='slippage')quote.slippageBps=280;
  if(kind==='stale')quote.timestamp=now-90000;
  return {prices,quote};
}
