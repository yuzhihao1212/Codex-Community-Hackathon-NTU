import {spawn} from 'child_process';import fs from 'fs';
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
export async function open(url,{w=1280,h=720,dsf=1.5,port=9340,calm=false,mobile=false,flag=0}={}){
 const ch=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--use-angle=metal','--enable-gpu','--mute-audio','--autoplay-policy=no-user-gesture-required','--hide-scrollbars',`--window-size=${w},${h}`,...(flag?['--force-device-scale-factor='+flag]:[]),'--remote-debugging-port='+port,'--user-data-dir='+process.cwd()+'/prof'+port,'about:blank'],{stdio:'ignore'});
 let t;for(let i=0;i<60&&!t;i++){await wait(150);t=await fetch(`http://127.0.0.1:${port}/json`).then(r=>r.json()).then(a=>a.find(x=>x.type==='page')).catch(()=>null)}
 const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0;const cbs={},errs=[],on={};
 ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){cbs[d.id]?.(d.result??d.error);delete cbs[d.id]}else on[d.method]?.(d.params);if(d.method==='Runtime.exceptionThrown')errs.push(d.params.exceptionDetails.exception?.description??d.params.exceptionDetails.text);if(d.method==='Runtime.consoleAPICalled'&&['error','warning'].includes(d.params.type))errs.push(d.params.args.map(a=>a.value??a.description).join(' '))};
 const cmd=(method,params={})=>new Promise(r=>{cbs[++id]=r;ws.send(JSON.stringify({id,method,params}))});
 await cmd('Runtime.enable');await cmd('Page.enable');await cmd('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:flag?0:dsf,mobile});
 if(calm)await cmd('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 await cmd('Page.navigate',{url});await wait(900);
 const p={cmd,on,errs,wait,
  js:async e=>{const r=await cmd('Runtime.evaluate',{expression:e,awaitPromise:true,returnByValue:true,userGesture:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.exception?.description);return r.result?.value},
  shot:async f=>{const r=await cmd('Page.captureScreenshot',{format:'png'});fs.writeFileSync(f,Buffer.from(r.data,'base64'))},
  key:async(k,c)=>{const code={ArrowRight:39,ArrowLeft:37,Enter:13,Home:36,End:35,Escape:27}[k]??k.toUpperCase().charCodeAt(0);const q={key:k,code:c??k,windowsVirtualKeyCode:code,...(k.length===1?{text:k}:{})};await cmd('Input.dispatchKeyEvent',{type:'keyDown',...q});await cmd('Input.dispatchKeyEvent',{type:'keyUp',...q})},
  mouse:(type,x,y,o={})=>cmd('Input.dispatchMouseEvent',{type,x,y,button:type==='mouseMoved'&&!o.drag?'none':'left',buttons:o.drag?1:0,clickCount:type==='mouseMoved'?0:1}),
  close:()=>{ch.kill()}};
 p.click=async(x,y)=>{await p.mouse('mouseMoved',x,y);await p.mouse('mousePressed',x,y);await p.mouse('mouseReleased',x,y)};
 return p}
