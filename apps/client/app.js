const API_BASE = window.location.origin;
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const stats = document.getElementById('stats');
const errorEl = document.getElementById('error');
const leaderboardEl = document.getElementById('leaderboard');
const nameInput = document.getElementById('name');

let challenge;
let strokes = [];
let active = null;
const startMs = Date.now();

const dist = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pointFromEvent = (event) => {
  const r = canvas.getBoundingClientRect();
  return { x: event.clientX - r.left, y: event.clientY - r.top, t: Date.now() - startMs };
};

function draw() {
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle = '#778da9'; ctx.lineWidth = 4; ctx.beginPath();
  challenge.basePath.forEach((p,i)=> i===0 ? ctx.moveTo(p.x,p.y) : ctx.lineTo(p.x,p.y)); ctx.stroke();
  ctx.fillStyle = '#ff6b6b'; ctx.beginPath(); ctx.arc(challenge.startPoint.x, challenge.startPoint.y, 8, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle='#00b894'; ctx.lineWidth=5;
  [...strokes, ...(active?[active]:[])].forEach(s=>{ ctx.beginPath(); s.points.forEach((p,i)=> i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y)); ctx.stroke(); });
  const usedInk = Math.round(strokes.reduce((a,s)=>a+s.length,0)+(active?.length||0));
  stats.textContent = `Strokes: ${strokes.length}/${challenge.rules.maxStrokes} · Ink: ${usedInk}/${challenge.rules.inkBudget}`;
}

function setError(message=''){ errorEl.textContent = message; }

canvas.addEventListener('pointerdown', (event)=>{
  if (strokes.length >= challenge.rules.maxStrokes) return setError('Stroke limit reached.');
  const p = pointFromEvent(event);
  if (!strokes.length && dist(p, challenge.startPoint) > challenge.rules.startPointTolerance) return setError('First stroke must start near red point.');
  active = { id: crypto.randomUUID(), points:[p], length:0 }; setError(''); draw();
});
canvas.addEventListener('pointermove', (event)=>{
  if (!active) return;
  const p = pointFromEvent(event);
  const prev = active.points[active.points.length-1];
  const seg = dist(prev,p);
  const ink = strokes.reduce((a,s)=>a+s.length,0) + active.length + seg;
  if (ink > challenge.rules.inkBudget) return setError('Ink budget reached.');
  active.points.push(p); active.length += seg; draw();
});
window.addEventListener('pointerup', ()=>{ if (active){ strokes.push(active); active=null; draw(); }});

document.getElementById('clear').onclick = ()=>{ strokes=[]; active=null; setError(''); draw(); };

document.getElementById('submit').onclick = async ()=>{
  if (!strokes.length) return setError('Add at least one stroke.');
  await fetch(`/challenges/${challenge.id}/attempts`, {
    method:'POST', headers:{'content-type':'application/json'},
    body: JSON.stringify({ challengeId: challenge.id, userName: nameInput.value || 'guest', strokeCount: strokes.length, totalLength: strokes.reduce((a,s)=>a+s.length,0), timeMs: Date.now()-startMs, strokes })
  });
  await loadLeaderboard();
};

async function vote(id){ await fetch(`/attempts/${id}/votes`,{method:'POST'}); await loadLeaderboard(); }

async function loadLeaderboard(){
  const list = await fetch(`/challenges/${challenge.id}/leaderboard`).then(r=>r.json());
  leaderboardEl.innerHTML = list.map(a=>`<article><strong>${a.userName}</strong> · ${a.votes} votes · ${a.strokeCount} strokes <button data-id="${a.id}">👍 Vote</button></article>`).join('') || '<p>No attempts yet.</p>';
  leaderboardEl.querySelectorAll('button').forEach((button)=> button.onclick = ()=> vote(button.dataset.id));
}

(async()=>{
  challenge = await fetch('/challenges').then(r=>r.json()).then(l=>l[0]);
  draw();
  await loadLeaderboard();
})();
