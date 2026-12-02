const {spawn} = require("node:child_process");
const {connect} = require("node:net");
const {setTimeout: delay} = require("node:timers/promises");
const {resolve} = require("node:path");
const home = "http://127.0.0.1:8000/";
async function ready() {
  try {
    const health = await fetch(home+"healthz", {signal:AbortSignal.timeout(750), redirect:"error"});
    return health.ok && health.headers.get("X-Khukh-Tenger") === "demo" && (await health.json()).status === "ok";
  } catch { return false; }
}
function occupied() {
  return new Promise(done => {
    const socket = connect(8000,"127.0.0.1");
    socket.once("connect", () => { socket.destroy(); done(true); });
    socket.once("error", () => done(false));
  });
}
function openHome() {
  console.log(home);
  if (process.platform === "win32" && process.argv[2] !== "--no-browser")
    spawn("cmd.exe", ["/d","/c","start","",home], {stdio:"ignore",windowsHide:true}).unref();
}
async function start() {
  if (await ready()) { openHome(); return; }
  if (await occupied()) {
    if (await ready()) { openHome(); return; }
    throw Error("Another program is using port 8000.");
  }
  const child = spawn(process.execPath,["server.js"],{cwd:resolve(__dirname,".."),stdio:"inherit",
    env:{...process.env,HOST:"127.0.0.1",PORT:"8000"}});
  let exited = false;
  child.once("exit", () => { exited = true; });
  for (let i=0; i<50; i++) {
    if (await ready()) { openHome(); if (!exited) console.log("Use Ctrl+C or close this window to stop."); return; }
    if (exited) break;
    await delay(100);
  }
  if (!exited) child.kill();
  throw Error("The local demo did not start.");
}
start().catch(error => {console.error(error.message);process.exitCode=1;});
