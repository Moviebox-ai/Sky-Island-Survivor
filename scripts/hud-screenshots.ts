import {mkdir} from 'node:fs/promises';
// @ts-ignore Playwright is an optional local-only dependency used by this capture utility.
import {chromium} from 'playwright';
const base=process.env.HUD_BASE_URL??'http://127.0.0.1:3000';
const cases=[{name:'640x360',width:640,height:360,dpr:1},{name:'740x360',width:740,height:360,dpr:1},{name:'844x390',width:844,height:390,dpr:1},{name:'932x430',width:932,height:430,dpr:1},{name:'2412x1084-dpr3',width:2412,height:1084,dpr:3},{name:'tablet-1180x820',width:1180,height:820,dpr:2},{name:'desktop-1920x1080',width:1920,height:1080,dpr:1}];
await mkdir('artifacts/hud',{recursive:true});
const browser=await chromium.launch({headless:true});
try{
 for(const item of cases){
  const context=await browser.newContext({viewport:{width:item.width,height:item.height},deviceScaleFactor:item.dpr,isMobile:item.dpr>1,hasTouch:item.dpr>1});
  const page=await context.newPage();
  await page.goto(base,{waitUntil:'networkidle'});
  const start=page.getByRole('button',{name:/start|begin|new game/i}).first();
  if(await start.count()) await start.click({timeout:5000}).catch(()=>undefined);
  await page.waitForTimeout(1800);
  await page.screenshot({path:`artifacts/hud/${item.name}.png`,fullPage:false});
  await context.close();
 }
}finally{await browser.close();}
