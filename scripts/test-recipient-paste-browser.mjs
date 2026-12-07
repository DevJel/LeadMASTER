// Synthetic local end-to-end recipient paste test. No production account or outbound send.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {chromium} from 'playwright';

const root=resolve('public');
const server=createServer(async(req,res)=>{
  const url=new URL(req.url||'/', 'http://localhost');
  if(url.pathname.startsWith('/api/')){
    let value={};
    if(url.pathname==='/api/workspace/actions') value={data:{records:[]}};
    else if(url.pathname==='/api/admin/mail') value={items:[]};
    res.writeHead(200,{'content-type':'application/json'});
    return res.end(JSON.stringify(value));
  }
  const relative=url.pathname==='/'?'dashboard.html':url.pathname.slice(1);
  const file=resolve(root,relative);
  if(!file.startsWith(root+sep)){res.writeHead(403);return res.end();}
  try{
    const data=await readFile(file);
    res.writeHead(200,{'content-type':({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp'})[extname(file)]||'application/octet-stream'});
    res.end(data);
  }catch{res.writeHead(404);res.end();}
});
await new Promise(resolveListen=>server.listen(0,'127.0.0.1',resolveListen));
let browser;
try{
  browser=await chromium.launch({headless:true,...(process.env.LOCAL_CHROMIUM?{executablePath:process.env.LOCAL_CHROMIUM}:{}),args:['--no-sandbox']});
  for(const count of [100,150]){
    const context=await browser.newContext();
    await context.grantPermissions(['clipboard-read','clipboard-write']);
    const page=await context.newPage();
    await page.addInitScript(()=>Object.defineProperty(document,'visibilityState',{get:()=> 'hidden'}));
    await page.goto(`http://127.0.0.1:${server.address().port}/dashboard.html`,{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:'Compose',exact:true}).first().click();
    await page.getByRole('heading',{name:'New Message',exact:true}).waitFor({timeout:10000});
    const addresses=Array.from({length:count},(_,i)=>`User${String(i+1).padStart(3,'0')}@Example.com`);
    const pasted=addresses.join(count===100?'\n':', ');
    const input=page.locator('#bulk-recipient-paste');
    await page.evaluate(async value=>navigator.clipboard.writeText(value),pasted);
    await input.click();
    await page.keyboard.press('Control+V');
    assert.equal(await input.inputValue(),pasted,`clipboard paste populated the input for ${count} addresses`);
    await page.getByRole('button',{name:'Clean & add recipients',exact:true}).click();
    await page.getByText(`${count} unique valid`,{exact:false}).waitFor({timeout:10000});
    await page.getByText(`Current To recipients: ${count}`,{exact:true}).waitFor({timeout:10000});
    assert.equal(await page.locator('button[aria-label^="Remove user"]').count(),count,`all ${count} recipient chips are rendered`);
    assert.equal(await page.getByText(/Trims spaces, lowercases addresses and removes duplicates/).count(),0,'removed helper copy is not displayed');
    assert.equal(await page.getByText(/up to 100|100 entries|\/100/).count(),0,'no 100-recipient UI limit is displayed');
    await context.close();
  }
  console.log('Recipient paste E2E passed: real browser clipboard paste, import, normalization and chips for 100 and 150 recipients. No send request was made.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolveClose=>server.close(resolveClose));
}
