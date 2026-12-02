const { app, BrowserWindow, Tray, Menu, ipcMain, shell, globalShortcut, nativeImage } = require('electron');
const path = require('node:path');
const { spawn } = require('node:child_process');
const http = require('node:http');
let win, tray, nextServer, musicWin;
const PORT = 3217;
const isDev = process.env.ELISA_DEV === '1';
function waitForServer(url, attempts=60) {
  return new Promise((resolve,reject)=>{ let n=0; const ping=()=>{ const req=http.get(url,res=>{res.resume();resolve();}); req.on('error',()=>{ if(++n>=attempts) reject(new Error('Next.js server did not start')); else setTimeout(ping,500); }); }; ping(); });
}
function createWindow(){
  win=new BrowserWindow({width:1500,height:920,minWidth:980,minHeight:640,show:false,backgroundColor:'#050806',title:'ELISA AI',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
  win.webContents.setWindowOpenHandler(({url})=>{ if(/^https?:\/\//i.test(url)) shell.openExternal(url); return {action:'deny'}; });
  win.webContents.session.setPermissionRequestHandler((_wc,permission,callback)=>callback(['media','notifications'].includes(permission)));
  win.loadURL(`http://localhost:${PORT}`);
  win.once('ready-to-show',()=>win.show());
  win.on('close',e=>{ if(!app.isQuitting){ e.preventDefault(); win.hide(); } });
}
function createTray(){
  // Electron's built-in app icon is used as a fallback if no custom icon is supplied.
  tray=new Tray(nativeImage.createFromPath(path.join(__dirname,'elisa-tray.png')));
  tray.setToolTip('ELISA AI is running');
  tray.setContextMenu(Menu.buildFromTemplate([{label:'Show ELISA',click:()=>{win.show();win.focus();}},{label:'Pause / resume by using the Talk control',enabled:false},{type:'separator'},{label:'Quit ELISA',click:()=>{app.isQuitting=true;app.quit();}}]));
  tray.on('double-click',()=>{win.show();win.focus();});
}
const APP_COMMANDS={
  chrome:['cmd.exe',['/c','start','','chrome']], edge:['cmd.exe',['/c','start','','msedge']], firefox:['cmd.exe',['/c','start','','firefox']], brave:['cmd.exe',['/c','start','','brave']],
  notepad:['notepad.exe',[]], calculator:['calc.exe',[]], explorer:['explorer.exe',[]], taskmgr:['taskmgr.exe',[]], mspaint:['mspaint.exe',[]],
  code:['cmd.exe',['/c','start','','code']], spotify:['cmd.exe',['/c','start','','spotify']], discord:['cmd.exe',['/c','start','','discord']], steam:['cmd.exe',['/c','start','','steam']], vlc:['cmd.exe',['/c','start','','vlc']], obs:['cmd.exe',['/c','start','','obs64']],
  word:['cmd.exe',['/c','start','','winword']], excel:['cmd.exe',['/c','start','','excel']], powerpoint:['cmd.exe',['/c','start','','powerpnt']], teams:['cmd.exe',['/c','start','','ms-teams']], whatsapp:['cmd.exe',['/c','start','','whatsapp']], telegram:['cmd.exe',['/c','start','','telegram']], 'ms-settings:':['cmd.exe',['/c','start','','ms-settings:']]
};
ipcMain.handle('elisa:open-app',async(_e,name)=>{
  const cmd=APP_COMMANDS[String(name||'').toLowerCase()];
  if(!cmd) return {ok:false,message:'App is not in the approved launch list'};
  try { spawn(cmd[0],cmd[1],{detached:true,stdio:'ignore',windowsHide:true}).unref(); return {ok:true}; }
  catch(err){ return {ok:false,message:String(err.message||err)}; }
});

function openYouTubeMini(query='') {
  const q = String(query || '').trim().slice(0, 180);
  const url = q ? `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` : 'https://www.youtube.com/';
  if (musicWin && !musicWin.isDestroyed()) {
    musicWin.show();
    musicWin.focus();
    musicWin.loadURL(url);
    return { ok: true };
  }
  musicWin = new BrowserWindow({
    width: 520, height: 430, minWidth: 420, minHeight: 320,
    title: 'ELISA · Music Player', parent: win, alwaysOnTop: true,
    autoHideMenuBar: true, backgroundColor: '#070b09',
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  });
  musicWin.webContents.setWindowOpenHandler(({ url: target }) => {
    if (/^https:\/\//i.test(target) && new URL(target).hostname.endsWith('youtube.com')) {
      musicWin.loadURL(target);
    } else if (/^https:\/\//i.test(target)) shell.openExternal(target);
    return { action: 'deny' };
  });
  musicWin.on('closed', () => { musicWin = null; });
  musicWin.loadURL(url);
  return { ok: true };
}

ipcMain.handle('elisa:youtube-mini-open', async (_event, query) => {
  try { return openYouTubeMini(query); }
  catch (err) { return { ok: false, message: String(err.message || err) }; }
});
ipcMain.handle('elisa:youtube-mini-control', async (_event, action) => {
  if (action === 'close') { if (musicWin && !musicWin.isDestroyed()) musicWin.close(); return { ok: true }; }
  if (!musicWin || musicWin.isDestroyed()) return { ok: false, message: 'Music player is not open' };
  const scripts = {
    pause: `document.querySelector('video')?.pause()`,
    resume: `document.querySelector('video')?.play()`,
    next: `document.querySelector('a.ytp-next-button, button.ytp-next-button')?.click() || document.querySelector('video')?.pause()`
  };
  if (!scripts[action]) return { ok: false, message: 'Unsupported music action' };
  try { await musicWin.webContents.executeJavaScript(scripts[action], true); return { ok: true }; }
  catch (err) { return { ok: false, message: String(err.message || err) }; }
});

ipcMain.handle('elisa:open-url',async(_e,url)=>{
  try { const u=new URL(String(url)); if(!['https:','http:'].includes(u.protocol)) throw new Error('Only web URLs are allowed'); await shell.openExternal(u.toString()); return {ok:true}; }
  catch(err){ return {ok:false,message:String(err.message||err)}; }
});
app.whenReady().then(async()=>{
  if(!isDev){ nextServer=spawn(process.env.NODE_EXECUTABLE || 'node',[path.join(__dirname,'..','node_modules','next','dist','bin','next'),'start','-p',String(PORT)],{cwd:path.join(__dirname,'..'),stdio:'ignore',windowsHide:true}); }
  try { await waitForServer(`http://localhost:${PORT}`); createWindow(); createTray(); globalShortcut.register('CommandOrControl+Shift+Space',()=>{ if(!win)return; if(win.isVisible())win.hide();else{win.show();win.focus();} }); }
  catch(err){ console.error(err); app.quit(); }
});
app.on('before-quit',()=>{app.isQuitting=true;globalShortcut.unregisterAll();if(nextServer)nextServer.kill();});
app.on('window-all-closed',()=>{ /* keep tray companion alive */ });
