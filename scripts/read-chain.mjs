import {JsonRpcProvider,Contract,formatUnits} from 'ethers';
import {mkdir,writeFile} from 'node:fs/promises';
const provider=new JsonRpcProvider('https://mainnet.hsk.xyz');
try{
const network=await provider.getNetwork();if(network.chainId!==177n)throw new Error('Expected HSK Chain 177');
const block=await provider.getBlock('latest');
const address='0x86CE42c1b714149Dc3A7b17169EF67b5F78A224b';
const oracle=new Contract(address,['function decimals() view returns(uint8)','function latestRoundData() view returns(uint80,int256,uint256,uint256,uint80)'],provider);
const [decimals,round]=await Promise.all([oracle.decimals({blockTag:block.number}),oracle.latestRoundData({blockTag:block.number})]);
const observedAt=Date.now(),updatedAt=Number(round[3])*1000;
const evidence={observedAt:new Date(observedAt).toISOString(),source:'https://mainnet.hsk.xyz',readOnly:true,chainId:177,blockNumber:block.number,blockHash:block.hash,blockTimestamp:new Date(block.timestamp*1000).toISOString(),oracle:{address,source:'https://docs.hskchain.net/docs/Build-on-HashKey-Chain/Tools/Oracle',roundId:String(round[0]),decimals:Number(decimals),answerRaw:String(round[1]),priceUSD:formatUnits(round[1],decimals),updatedAt:new Date(updatedAt).toISOString(),ageSeconds:Math.floor((observedAt-updatedAt)/1000),freshWithin30Seconds:updatedAt<=observedAt&&observedAt-updatedAt<=30000,decision:updatedAt<=observedAt&&observedAt-updatedAt<=30000?'fresh':'reject-stale-or-future'},mainnetDeployment:false,realTrade:false};
await mkdir('evidence',{recursive:true});await writeFile('evidence/hsk-readonly.json',JSON.stringify(evidence,null,2));console.log(JSON.stringify(evidence,null,2));
}finally{provider.destroy();}
