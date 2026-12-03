import {build} from 'esbuild';
import {mkdir,copyFile,writeFile,readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import solc from 'solc';
await mkdir('dist',{recursive:true});await mkdir('artifacts',{recursive:true});
const sources={};for(const file of ['GuardrailVault.sol','TestMocks.sol'])sources[file]={content:await readFile('contracts/'+file,'utf8')};
const output=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{optimizer:{enabled:true,runs:200},evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}})));
for(const error of output.errors||[])if(error.severity==='error')throw new Error(error.formattedMessage);
await writeFile('artifacts/contracts.json',JSON.stringify(output.contracts,null,2));
const vault=output.contracts['GuardrailVault.sol'].GuardrailVault;
await writeFile('dist/vault.json',JSON.stringify({abi:vault.abi,bytecode:'0x'+vault.evm.bytecode.object}));
const bundle=await build({entryPoints:['src/app.mjs'],bundle:true,format:'esm',outfile:'dist/app.js',minify:true,target:'es2022',metafile:true,legalComments:'eof'});
await writeFile('artifacts/bundle-metafile.json',JSON.stringify(bundle.metafile,null,2));
const packages=new Set();
for(const file of Object.keys(bundle.metafile.inputs)){
  const parts=file.replaceAll('\\','/').split('/');const n=parts.lastIndexOf('node_modules');
  if(n<0)continue;packages.add(parts.slice(0,n+(parts[n+1].startsWith('@')?3:2)).join('/'));
}
let notices='Third-party notices for the browser bundle\nGenerated from the packages actually included by esbuild.\nPreserve these notices when redistributing dist/.\n\n';
for(const dir of [...packages].sort()){
  const info=JSON.parse(await readFile(path.join(dir,'package.json'),'utf8'));
  const licenseFiles=(await readdir(dir)).filter(n=>/^(license|licence|copying|notice)(\.|$)/i.test(n));
  if(!licenseFiles.length)throw new Error('Missing license notice: '+info.name);
  notices+='='.repeat(72)+'\n'+info.name+' '+info.version+' | '+info.license+'\n';
  for(const name of licenseFiles)notices+='\n'+name+'\n'+await readFile(path.join(dir,name),'utf8')+'\n';
}
await writeFile('THIRD_PARTY_NOTICES.txt',notices);
await writeFile('dist/THIRD_PARTY_NOTICES.txt',notices);
await Promise.all(['index.html','styles.css'].map(file=>copyFile('src/'+file,'dist/'+file)));
console.log('Built browser app and Solidity contracts');
