const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const socket = io();
const players = {};
let myId = null;
let joined = false;
let x = 470, y = 390, direction = "down";
const keys = new Set();
const held = new Set();
const WORLD_W = 1200, WORLD_H = 800;

function drawWorld() {
  ctx.fillStyle = "#91d39d"; ctx.fillRect(0,0,WORLD_W,WORLD_H);
  // rumput berpola
  for(let i=0;i<260;i++){const px=(i*173)%WORLD_W, py=(i*97)%WORLD_H;ctx.fillStyle=i%2?"#83c990":"#9bdba4";ctx.beginPath();ctx.arc(px,py,2.5,0,Math.PI*2);ctx.fill();}
  // jalan
  ctx.fillStyle="#e8d5a7";ctx.fillRect(0,350,WORLD_W,115);ctx.fillRect(535,0,120,WORLD_H);
  ctx.fillStyle="#f3e2b9";ctx.fillRect(0,355,WORLD_W,8);ctx.fillRect(0,452,WORLD_W,8);
  // pantai dan laut di bagian atas
  ctx.fillStyle="#63c7d5";ctx.fillRect(0,0,WORLD_W,125);
  ctx.fillStyle="#f2d99c";ctx.fillRect(0,125,WORLD_W,35);
  for(let i=0;i<30;i++){ctx.fillStyle="#ffffff55";ctx.fillRect((i*79)%WORLD_W,25+(i%4)*18,35,3);}
  // rumah-rumah
  house(150,215,"Rumah"); house(880,205,"Warung"); house(930,545,"Balai Desa"); house(170,555,"Rumah");
  // pohon
  for(let i=0;i<32;i++){let px=(i*137+60)%WORLD_W, py=(i*191+180)%WORLD_H;if((py>320&&py<470)||(px>520&&px<670))continue;tree(px,py);}
  // papan nama
  ctx.fillStyle="#fff";ctx.font="bold 20px system-ui";ctx.textAlign="center";ctx.fillText("SELAMAT DATANG DI DESA CERIA",600,190);
  ctx.font="14px system-ui";ctx.fillStyle="#3b7652";ctx.fillText("Pantai • Warung • Balai Desa",600,213);
}
function house(hx,hy,label){ctx.fillStyle="#b96c4e";ctx.beginPath();ctx.moveTo(hx-8,hy+25);ctx.lineTo(hx+65,hy-25);ctx.lineTo(hx+138,hy+25);ctx.closePath();ctx.fill();ctx.fillStyle="#fff0d6";ctx.fillRect(hx,hy+25,130,78);ctx.fillStyle="#7c5140";ctx.fillRect(hx+52,hy+58,28,45);ctx.fillStyle="#a9dce2";ctx.fillRect(hx+12,hy+43,25,22);ctx.fillRect(hx+94,hy+43,25,22);ctx.fillStyle="#fff";ctx.font="bold 13px system-ui";ctx.textAlign="center";ctx.fillText(label,hx+65,hy+122);}
function tree(tx,ty){ctx.fillStyle="#8b5c3c";ctx.fillRect(tx-5,ty+5,10,22);ctx.fillStyle="#2f995d";ctx.beginPath();ctx.arc(tx,ty,22,0,Math.PI*2);ctx.fill();ctx.fillStyle="#54b96f";ctx.beginPath();ctx.arc(tx-9,ty-7,13,0,Math.PI*2);ctx.fill();}
function drawPlayer(p,isMe=false){ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle="#0002";ctx.beginPath();ctx.ellipse(0,15,14,6,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=p.color||"#ff9b70";ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.fill();ctx.fillStyle="#ffe0bd";ctx.beginPath();ctx.arc(0,-2,9,0,Math.PI*2);ctx.fill();ctx.fillStyle="#49382e";ctx.beginPath();ctx.arc(0,-7,9,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle="#333";ctx.beginPath();ctx.arc(-3,-2,1.3,0,Math.PI*2);ctx.arc(3,-2,1.3,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.font="bold 13px system-ui";ctx.textAlign="center";ctx.strokeStyle="#37664a";ctx.lineWidth=3;ctx.strokeText(p.name||"Pemain",0,-23);ctx.fillText(p.name||"Pemain",0,-23);if(isMe){ctx.fillStyle="#fff";ctx.font="10px system-ui";ctx.fillText("KAMU",0,31);}ctx.restore();}
function render(){drawWorld();for(const [id,p] of Object.entries(players)){if(id!==myId)drawPlayer(p);}if(joined)drawPlayer({x,y,name:players[myId]?.name||"Kamu",color:players[myId]?.color},true);requestAnimationFrame(render);}
render();

function join(){if(joined)return;let name=localStorage.getItem("bbl_name")||prompt("Masukkan nama pemain (maksimal 18 karakter):","Pemain Baru")||"Pemain";name=name.trim().slice(0,18)||"Pemain";localStorage.setItem("bbl_name",name);socket.emit("join",name);}
socket.on("connect",()=>{document.getElementById("connection").textContent="Terhubung";join();});
socket.on("disconnect",()=>{document.getElementById("connection").textContent="Koneksi terputus…";});
socket.on("welcome",data=>{myId=data.id;Object.assign(players,data.players);joined=true;document.getElementById("onlineCount").textContent=Object.keys(players).length+" pemain online";});
socket.on("playerJoined",p=>{players[p.id]=p;systemMessage(p.name+" bergabung ke desa.");});
socket.on("playerMoved",p=>{players[p.id]=p;});
socket.on("playerLeft",id=>{if(players[id])systemMessage(players[id].name+" keluar dari desa.");delete players[id];});
socket.on("count",n=>document.getElementById("onlineCount").textContent=n+" pemain online");

function moveLoop(){if(joined){let dx=0,dy=0;if(keys.has("ArrowUp")||keys.has("w")||held.has("up"))dy=-1;if(keys.has("ArrowDown")||keys.has("s")||held.has("down"))dy=1;if(keys.has("ArrowLeft")||keys.has("a")||held.has("left"))dx=-1;if(keys.has("ArrowRight")||keys.has("d")||held.has("right"))dx=1;if(dx||dy){const len=Math.hypot(dx,dy);x=Math.max(25,Math.min(WORLD_W-25,x+dx/len*3.2));y=Math.max(25,Math.min(WORLD_H-25,y+dy/len*3.2));direction=Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up");players[myId]={...(players[myId]||{}),x,y,direction};socket.emit("move",{x,y,direction});}}setTimeout(moveLoop,35);}
moveLoop();
window.addEventListener("keydown",e=>{const k=e.key.length===1?e.key.toLowerCase():e.key;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"," "].includes(k))e.preventDefault();keys.add(k);});
window.addEventListener("keyup",e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
document.querySelectorAll(".mobile-pad button").forEach(btn=>{const d=btn.dataset.dir;btn.addEventListener("pointerdown",e=>{e.preventDefault();held.add(d);btn.setPointerCapture(e.pointerId);});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>btn.addEventListener(ev,()=>held.delete(d)));});
const form=document.getElementById("chatForm"), input=document.getElementById("chatInput"), messages=document.getElementById("messages");
form.addEventListener("submit",e=>{e.preventDefault();const msg=input.value.trim();if(msg&&joined)socket.emit("chat",msg);input.value="";});
socket.on("chat",m=>{const row=document.createElement("p");row.className="message";const name=document.createElement("b");name.textContent=m.name+": ";const body=document.createTextNode(m.message);const time=document.createElement("time");time.textContent=new Date(m.time).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"});row.append(name,body,time);messages.appendChild(row);messages.scrollTop=messages.scrollHeight;});
function systemMessage(text){const el=document.createElement("div");el.className="system-msg";el.textContent=text;messages.appendChild(el);messages.scrollTop=messages.scrollHeight;}
