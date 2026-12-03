import ganache from 'ganache';
import {BrowserProvider,ContractFactory,Wallet,parseUnits,MaxUint256} from 'ethers';
import {readFile,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const artifacts=JSON.parse(await readFile('artifacts/contracts.json','utf8'));
const transport=ganache.provider({logging:{quiet:true},chain:{chainId:177,hardfork:'shanghai'},wallet:{totalAccounts:3,defaultBalance:100}});
const provider=new BrowserProvider(transport);provider.pollingInterval=10;
const owner=await provider.getSigner(0), stranger=await provider.getSigner(1);
const signingWallet=new Wallet(Object.values(transport.getInitialAccounts())[0].secretKey);
const outcomes=[];
async function deploy(file,name,args=[]){const a=artifacts[file][name];const c=await new ContractFactory(a.abi,'0x'+a.evm.bytecode.object,owner).deploy(...args);await c.waitForDeployment();return c;}
async function test(name,fn){try{await fn();outcomes.push({name,passed:true});console.log('PASS '+name);}catch(error){outcomes.push({name,passed:false,error:error.shortMessage||error.message});console.error('FAIL '+name+': '+(error.shortMessage||error.message));}}
const ti=await deploy('TestMocks.sol','TestToken'),to=await deploy('TestMocks.sol','TestToken'),router=await deploy('TestMocks.sol','TestRouter');
const vault=await deploy('GuardrailVault.sol','GuardrailVault',[await router.getAddress(),await ti.getAddress(),await to.getAddress(),20n,50n,100n]);
await(await ti.mint(await vault.getAddress(),200n)).wait();
const domain={name:'GuardrailVault',version:'1',chainId:177,verifyingContract:await vault.getAddress()};
const types={Order:[{name:'amountIn',type:'uint256'},{name:'quotedOut',type:'uint256'},{name:'minOut',type:'uint256'},{name:'deadline',type:'uint256'},{name:'nonce',type:'uint256'}]};
async function order(changes={},signer=signingWallet){const block=await provider.getBlock('latest');const value={amountIn:20n,quotedOut:40n,minOut:40n,deadline:BigInt(block.timestamp+55),nonce:BigInt(100+outcomes.length),...changes};return {...value,signature:await signer.signTypedData(domain,types,value)};}
const args=o=>[o.amountIn,o.quotedOut,o.minOut,o.deadline,o.nonce,o.signature];
await test('valid owner-signed trade fills and clears router allowance',async()=>{const o=await order();await(await vault.execute(...args(o))).wait();assert.equal(await ti.balanceOf(await vault.getAddress()),180n);assert.equal(await to.balanceOf(await vault.getAddress()),40n);assert.equal(await ti.allowance(await vault.getAddress(),await router.getAddress()),0n);assert.equal(await vault.usedNonces(o.nonce),true);globalThis.filled=o;});
await test('replayed nonce is rejected',async()=>assert.rejects(vault.execute.staticCall(...args(globalThis.filled))));
await test('non-executor is rejected',async()=>assert.rejects(vault.connect(stranger).execute.staticCall(...args(await order()))));
await test('unsigned attacker quote is rejected',async()=>{const other=new Wallet(Object.values(transport.getInitialAccounts())[1].secretKey);await assert.rejects(vault.execute.staticCall(...args(await order({},other))));});
await test('expired quote is rejected',async()=>{const block=await provider.getBlock('latest');await assert.rejects(vault.execute.staticCall(...args(await order({deadline:BigInt(block.timestamp-1)}))));});
await test('quote more than sixty seconds ahead is rejected',async()=>{const block=await provider.getBlock('latest');await assert.rejects(vault.execute.staticCall(...args(await order({deadline:BigInt(block.timestamp+600)}))));});
await test('per-trade token cap is enforced',async()=>assert.rejects(vault.execute.staticCall(...args(await order({amountIn:21n})))));
await test('unsafe minimum output is rejected',async()=>assert.rejects(vault.execute.staticCall(...args(await order({minOut:1n})))));
await test('slippage bound rounds up so small-unit trades cannot exceed the cap',async()=>assert.rejects(vault.execute.staticCall(...args(await order({minOut:39n})))));
await test('actual balance increase is checked even if router ignores minimum',async()=>{await(await router.setNumerator(1n)).wait();const o=await order();await assert.rejects(vault.execute.staticCall(...args(o)));assert.equal(await vault.usedNonces(o.nonce),false);await(await router.setNumerator(2n)).wait();});
await test('owner pause blocks an otherwise valid quote',async()=>{await(await vault.setPaused(true)).wait();await assert.rejects(vault.execute.staticCall(...args(await order())));await(await vault.setPaused(false)).wait();});
await test('non-owner cannot pause or withdraw',async()=>{await assert.rejects(vault.connect(stranger).setPaused.staticCall(true));await assert.rejects(vault.connect(stranger).withdraw.staticCall(await ti.getAddress(),1n));});
await test('daily cap includes earlier successful trades',async()=>{await(await vault.execute(...args(await order()))).wait();await assert.rejects(vault.execute.staticCall(...args(await order({nonce:999n}))));});
await test('EIP712 signature cannot be reused on another vault',async()=>{const second=await deploy('GuardrailVault.sol','GuardrailVault',[await router.getAddress(),await ti.getAddress(),await to.getAddress(),20n,50n,100n]);await(await ti.mint(await second.getAddress(),100n)).wait();await assert.rejects(second.execute.staticCall(...args(await order())));});
await test('owner can recover unspent tokens',async()=>{await(await vault.withdraw(await ti.getAddress(),1n)).wait();assert.equal(await ti.balanceOf(await owner.getAddress()),1n);});
await writeFile('artifacts/test-results.json',JSON.stringify({runAt:new Date().toISOString(),environment:'local Ganache EVM',chainId:177,notMainnet:true,results:outcomes},null,2));
await provider.destroy();await transport.disconnect();
if(outcomes.some(x=>!x.passed))process.exitCode=1;
