const {chromium}=require('/opt/node22/lib/node_modules/playwright');const path=require('path'),fs=require('fs');
(async()=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});const N=300,W=4;fs.mkdirSync(path.join(__dirname,'ov'),{recursive:true});
let next=0;await Promise.all([...Array(W)].map(async()=>{const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.goto('file://'+path.join(__dirname,'overlay.html'));await p.waitForSelector('body[data-ready]');
while(true){const i=next++;if(i>=N)break;await p.evaluate(t=>render(t),i/30);await p.screenshot({path:path.join(__dirname,'ov',String(i).padStart(4,'0')+'.png'),omitBackground:true})}}));
await b.close();console.log('overlay done')})();
