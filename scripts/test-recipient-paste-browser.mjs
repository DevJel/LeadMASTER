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
    else if(url.pathname==='/api/admin/assistant'){
      let body='';
      for await(const chunk of req) body+=chunk;
      if(body.includes('simulate-503@example.com')){
        res.writeHead(503,{'content-type':'application/json'});
        return res.end(JSON.stringify({error:'Assistant service is temporarily unavailable.'}));
      }
      value={reply:'AI review passed: addresses are syntactically formatted; mailbox existence is not verified.'};
    }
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
    const pasted=count===100?addresses.join('\n')+'\n'+addresses[0]+'\nnot-an-email\nfix@gmial.com':addresses.join(', ');
    const input=page.locator('textarea[aria-label="To recipients"]');
    await page.evaluate(async value=>navigator.clipboard.writeText(value),pasted);
    await input.click();
    await page.keyboard.press('Control+V');
    const expectedCount=count===100?count+1:count;
    await page.getByText(new RegExp(`${expectedCount} valid`)).waitFor({timeout:10000});
    const normalized=await input.inputValue();
    assert.equal(normalized.split(',').length,expectedCount,`all ${expectedCount} recipients are separated in the single To component`);
    assert.ok(normalized.includes('user001@example.com'),'addresses are lowercased');
    if(count===100){
      await page.getByText(/1 common typo correction\(s\) · 1 duplicate\(s\) removed · 1 invalid excluded/).waitFor({timeout:10000});
      assert.ok(normalized.includes('fix@gmail.com'),'known typo domain is corrected automatically');
      assert.ok(!normalized.includes('not-an-email'),'invalid entry is excluded automatically');
    }
    await page.getByRole('button',{name:'AI check',exact:true}).click();
    await page.getByText(/AI review passed/).waitFor({timeout:10000});
    if(count===100){
      await input.fill('simulate-503@example.com');
      await page.getByRole('button',{name:'AI check',exact:true}).click();
      await page.getByText(/temporarily unavailable/).waitFor({timeout:10000});
      await page.getByRole('button',{name:'AI check',exact:true}).waitFor({timeout:10000});
      assert.equal(await page.getByRole('button',{name:/AI checking/}).count(),0,'loading indicator clears after an AI service error');
    }
    assert.equal(await page.getByText(/up to 100|100 entries|\\/100/).count(),0,'no 100-recipient UI limit is displayed');
    await context.close();
  }
  console.log('Recipient E2E passed: real browser clipboard paste, unified recipient field, 100/150 address handling and AI review. No send request was made.');
}finally{
  if(browser)await browser.close();
  await new Promise(resolveClose=>server.close(resolveClose));
}
