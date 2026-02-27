import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const clientDir = join(__dirname, '../../client');

const attempts = [];
const reports = [];

function seeded(seed){ let value = seed % 2147483647; return ()=>((value = value * 48271 % 2147483647) / 2147483647); }
function generateChallenge(seed){
  const rand = seeded(seed); const points = [{x:180,y:40}];
  for(let i=0;i<12;i++) points.push({x:40+rand()*280,y:60+i*36+rand()*18});
  return { id:`daily-${seed}`, title:'Daily FewStrokes Challenge', seed, startPoint:points[0], basePath:points, rules:{maxStrokes:3, inkBudget:900, startPointTolerance:30}, createdAt:new Date().toISOString() };
}

const daySeed = Number(new Date().toISOString().slice(0,10).replaceAll('-',''));
const challenge = generateChallenge(daySeed);

function json(res, code, payload){ res.writeHead(code, {'content-type':'application/json','access-control-allow-origin':'*'}); res.end(JSON.stringify(payload)); }

async function body(req){ const chunks=[]; for await (const c of req) chunks.push(c); return chunks.length?JSON.parse(Buffer.concat(chunks).toString()):{}; }

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'OPTIONS') return json(res, 200, {});

  if (req.method === 'GET' && url.pathname === '/health') return json(res, 200, {ok:true});
  if (req.method === 'GET' && url.pathname === '/challenges') return json(res, 200, [challenge]);
  if (req.method === 'GET' && url.pathname === `/challenges/${challenge.id}`) return json(res, 200, challenge);
  if (req.method === 'GET' && url.pathname === `/challenges/${challenge.id}/leaderboard`) {
    const leaderboard = attempts.filter(a=>a.challengeId===challenge.id).sort((a,b)=>b.votes-a.votes || a.timeMs-b.timeMs).slice(0,10);
    return json(res, 200, leaderboard);
  }

  if (req.method === 'POST' && url.pathname === `/challenges/${challenge.id}/attempts`) {
    const data = await body(req);
    if (!data.challengeId || !Array.isArray(data.strokes)) return json(res, 400, {error:'invalid payload'});
    const attempt = { id: crypto.randomUUID(), challengeId:data.challengeId, userName:data.userName || 'guest', strokeCount:data.strokeCount, totalLength:data.totalLength, timeMs:data.timeMs, strokes:data.strokes, votes:0, createdAt:new Date().toISOString() };
    attempts.push(attempt);
    return json(res, 201, attempt);
  }

  if (req.method === 'POST' && url.pathname.startsWith('/attempts/') && url.pathname.endsWith('/votes')) {
    const id = url.pathname.split('/')[2]; const attempt = attempts.find(a=>a.id===id);
    if (!attempt) return json(res, 404, {error:'not found'});
    attempt.votes += 1; return json(res, 200, {votes:attempt.votes});
  }

  if (req.method === 'POST' && url.pathname.startsWith('/attempts/') && url.pathname.endsWith('/reports')) {
    const id = url.pathname.split('/')[2]; const data = await body(req);
    reports.push({id:crypto.randomUUID(), attemptId:id, reason:data.reason || 'other', createdAt:new Date().toISOString()});
    return json(res, 201, {status:'received'});
  }

  const filePath = url.pathname === '/' ? join(clientDir, 'index.html') : join(clientDir, url.pathname);
  try {
    const data = await readFile(filePath);
    const ext = extname(filePath);
    const type = ext === '.css' ? 'text/css' : ext === '.js' ? 'application/javascript' : 'text/html';
    res.writeHead(200, {'content-type': type});
    res.end(data);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
});

if (process.env.NODE_ENV !== 'test') {
  const port = Number(process.env.PORT || 3001);
  server.listen(port, ()=> console.log(`fewstrokes running on http://localhost:${port}`));
}

export { server, challenge };
