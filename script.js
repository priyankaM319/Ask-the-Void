/* ============ Ambient number field + convergence/blast canvas ============ */
const canvas = document.getElementById('bg');
const ctx = canvas.getContext('2d');
let W, H, DPR;

function resize(){
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(DPR,0,0,DPR,0,0);
}
resize();
window.addEventListener('resize', resize);

function randDigit(){ return Math.floor(Math.random()*10).toString(); }

const COUNT = window.innerWidth < 640 ? 46 : 90;
const particles = [];

for(let i=0;i<COUNT;i++){
  particles.push(makeAmbient());
}

function makeAmbient(){
  return {
    x: Math.random()*W,
    y: Math.random()*H,
    ch: randDigit(),
    size: 12 + Math.random()*20,
    baseAlpha: 0.08 + Math.random()*0.3,
    phase: Math.random()*Math.PI*2,
    speed: 0.4 + Math.random()*0.8,
    drift: (Math.random()-0.5)*0.15,
    color: Math.random() < 0.8 ? '232,234,242' : (Math.random()<0.5 ? '255,178,56':'108,140,255'),
    mode: 'ambient'
  };
}

let t = 0;
let mode = 'ambient'; // ambient | gather | spin | blast
let modeStart = 0;
const cx = () => W/2;
const cy = () => H/2;

function drawAmbient(dt){
  ctx.clearRect(0,0,W,H);
  for(const p of particles){
    p.phase += dt*0.001*p.speed;
    p.y += p.drift;
    if(p.y < -20) p.y = H+20;
    if(p.y > H+20) p.y = -20;
    const a = p.baseAlpha * (0.5 + 0.5*Math.sin(p.phase));
    const blur = 3 + 5*(1-Math.sin(p.phase)*0.5-0.5);
    ctx.save();
    ctx.font = `500 ${p.size}px 'IBM Plex Mono', monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = `rgba(${p.color},${a})`;
    ctx.shadowBlur = blur;
    ctx.fillStyle = `rgba(${p.color},${a})`;
    ctx.fillText(p.ch, p.x, p.y);
    ctx.restore();
    if(Math.random() < 0.002) p.ch = randDigit();
  }
}

/* --- convergence / globe / blast sequence --- */
let sphereParticles = [];

function beginSequence(){
  mode = 'gather';
  modeStart = performance.now();
  const n = 140;
  sphereParticles = [];
  for(let i=0;i<n;i++){
    const theta = Math.random()*Math.PI*2;
    const phi = Math.acos(2*Math.random()-1);
    sphereParticles.push({
      theta, phi,
      startX: Math.random()*W,
      startY: Math.random()*H,
      ch: randDigit(),
      size: 13 + Math.random()*8,
      color: Math.random()<0.75 ? '255,178,56' : '108,140,255',
      blastAngle: Math.random()*Math.PI*2,
      blastSpeed: 3 + Math.random()*6
    });
  }
}

function drawSequence(now){
  const elapsed = now - modeStart;
  ctx.clearRect(0,0,W,H);
  const R = Math.min(W,H)*0.14;

  if(mode === 'gather'){
    const dur = 900;
    const p = Math.min(elapsed/dur, 1);
    const ease = 1 - Math.pow(1-p, 3);
    const rot = ease * Math.PI * 1.2;
    for(const s of sphereParticles){
      const z = Math.sin(s.phi)*Math.cos(s.theta+rot);
      const targetX = cx() + R*Math.sin(s.phi)*Math.cos(s.theta+rot);
      const targetY = cy() + R*Math.cos(s.phi)*0.9;
      const x = s.startX + (targetX-s.startX)*ease;
      const y = s.startY + (targetY-s.startY)*ease;
      const scale = 0.5 + 0.5*((z+1)/2);
      drawDigit(s, x, y, scale, 0.3+0.7*ease);
    }
    if(p >= 1){ mode = 'spin'; modeStart = now; }
  }
  else if(mode === 'spin'){
    const dur = 650;
    const p = Math.min(elapsed/dur, 1);
    const rot = 1.2*Math.PI + p * Math.PI * 2.4;
    for(const s of sphereParticles){
      const z = Math.sin(s.phi)*Math.cos(s.theta+rot);
      const x = cx() + R*Math.sin(s.phi)*Math.cos(s.theta+rot);
      const y = cy() + R*Math.cos(s.phi)*0.9;
      const scale = 0.5 + 0.5*((z+1)/2);
      drawDigit(s, x, y, scale, 1);
    }
    // glow core
    const glow = ctx.createRadialGradient(cx(),cy(),0,cx(),cy(),R*1.4);
    glow.addColorStop(0, `rgba(255,178,56,${0.15+0.1*p})`);
    glow.addColorStop(1, 'rgba(255,178,56,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0,0,W,H);
    if(p >= 1){ mode = 'blast'; modeStart = now; }
  }
  else if(mode === 'blast'){
    const dur = 700;
    const p = Math.min(elapsed/dur, 1);
    const ease = p*p;
    // flash
    if(p < 0.15){
      ctx.fillStyle = `rgba(255,178,56,${0.5*(1-p/0.15)})`;
      ctx.beginPath();
      ctx.arc(cx(),cy(), R*(0.6+p*3), 0, Math.PI*2);
      ctx.fill();
    }
    for(const s of sphereParticles){
      const dist = ease * 420;
      const x = cx() + Math.cos(s.blastAngle)*dist;
      const y = cy() + Math.sin(s.blastAngle)*dist;
      const scale = 1 - ease*0.6;
      const alpha = 1 - p;
      drawDigit(s, x, y, scale, alpha);
    }
    if(p >= 1){
      mode = 'ambient';
      openChat();
    }
  }
}

function drawDigit(s, x, y, scale, alpha){
  ctx.save();
  ctx.font = `600 ${s.size*scale}px 'IBM Plex Mono', monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = `rgba(${s.color},${alpha})`;
  ctx.shadowBlur = 10;
  ctx.fillStyle = `rgba(${s.color},${alpha})`;
  ctx.fillText(s.ch, x, y);
  ctx.restore();
}

let lastTime = performance.now();
function loop(now){
  const dt = now - lastTime;
  lastTime = now;
  if(mode === 'ambient'){
    drawAmbient(dt);
  } else {
    drawSequence(now);
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ============ Interaction wiring ============ */
const askBtn = document.getElementById('askBtn');
const hint = document.getElementById('hint');
const chatOverlay = document.getElementById('chatOverlay');
const chatClose = document.getElementById('chatClose');
const chatBody = document.getElementById('chatBody');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');

askBtn.addEventListener('click', () => {
  askBtn.classList.add('hidden');
  hint.classList.add('hidden');
  beginSequence();
});

function openChat(){
  chatOverlay.classList.add('show');
  if(chatBody.children.length === 0){
    addMessage('bot', "Hi — I'm listening. Ask me anything and I'll do my best to answer.");
  }
  setTimeout(()=> chatInput.focus(), 300);
}

function closeChat(){
  chatOverlay.classList.remove('show');
  askBtn.classList.remove('hidden');
  hint.classList.remove('hidden');
}

chatClose.addEventListener('click', closeChat);
chatOverlay.addEventListener('click', (e) => { if(e.target === chatOverlay) closeChat(); });

function addMessage(role, text){
  const div = document.createElement('div');
  div.className = 'msg ' + role;
  div.textContent = text;
  chatBody.appendChild(div);
  chatBody.scrollTop = chatBody.scrollHeight;
}

function showTyping(){
  const div = document.createElement('div');
  div.className = 'typing';
  div.id = 'typingIndicator';
  div.innerHTML = '<span></span><span></span><span></span>';
  chatBody.appendChild(div);
  chatBody.scrollTop = chatBody.scrollHeight;
}
function hideTyping(){
  const el = document.getElementById('typingIndicator');
  if(el) el.remove();
}

/* Simple canned-response engine — swap this for a real API call when you connect a backend */
function mockReply(question){
  const q = question.toLowerCase();
  if(q.includes('who') && q.includes('you')) return "I'm a small interface built to demonstrate this design — connect me to a real model and I'll actually think.";
  if(q.includes('price') || q.includes('cost')) return "Pricing isn't wired up in this demo yet — that's the next thing to build.";
  if(q.includes('hello') || q.includes('hi')) return "Hey. Good to see you made it through the blast in one piece.";
  const generic = [
    "That's a good question — once this is connected to a real backend, I'll give you a proper answer.",
    "Noted. This demo doesn't call a live model yet, but the interaction is ready for one.",
    "I hear you. Wire me up to an API and I'll respond for real next time."
  ];
  return generic[Math.floor(Math.random()*generic.length)];
}

function sendMessage(){
  const text = chatInput.value.trim();
  if(!text) return;
  addMessage('user', text);
  chatInput.value = '';
  sendBtn.disabled = true;
  showTyping();
  setTimeout(() => {
    hideTyping();
    addMessage('bot', mockReply(text));
    sendBtn.disabled = false;
  }, 700 + Math.random()*700);
}

sendBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keydown', (e) => { if(e.key === 'Enter') sendMessage(); });
