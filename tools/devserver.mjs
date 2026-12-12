// Servidor local que corre worker.js con archivos del repo y una D1 falsa sobre SQLite.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { DatabaseSync } from 'node:sqlite';
const ROOT = process.argv[2], PORT = +process.argv[3], DBF = process.argv[4];
const W = (await import(path.join(ROOT, 'worker.js'))).default;
const sq = new DatabaseSync(DBF);
sq.exec('CREATE TABLE IF NOT EXISTS entries (p TEXT PRIMARY KEY, v TEXT, t INTEGER NOT NULL, seq INTEGER NOT NULL)');
sq.exec('CREATE TABLE IF NOT EXISTS config (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
sq.exec('CREATE TABLE IF NOT EXISTS subs (endpoint TEXT PRIMARY KEY, who TEXT, sub TEXT NOT NULL, rems TEXT NOT NULL, tz INTEGER NOT NULL, subject TEXT, updated INTEGER, last TEXT)');
sq.exec('CREATE TABLE IF NOT EXISTS docs (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, text TEXT NOT NULL, added INTEGER NOT NULL)');
// IA falsa para probar sin clave: contesta cuántos documentos recibió y repite la pregunta
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, o) => { if (String(u).startsWith('https://generativelanguage.googleapis.com')){ const b = JSON.parse(o.body);
  if (String(u).includes('gemini-flash-latest')) return new Response(JSON.stringify({error:{message:'not found'}}), {status:404});
  if (b.generationConfig?.responseMimeType === 'application/json'){ const audio = b.contents[0].parts.some(p => p.inlineData);
    const items = [{name:'Huevos revueltos', food:'Huevo', grams:100}, {name:'Tostado de miga raro', food:'', grams:150, kcal:400, protein:15, fat:20, netCarbs:35}];
    return new Response(JSON.stringify({candidates:[{content:{parts:[{text: JSON.stringify({transcript: audio ? '(audio de prueba)' : 'dos huevos y un tostado', items})}]}}]}), {headers:{'content-type':'application/json'}}); }
  const n = (b.systemInstruction.parts[0].text.match(/<documento /g) || []).length, q = b.contents.at(-1).parts[0].text;
  return new Response(JSON.stringify({candidates:[{content:{parts:[{text:`(prueba ${String(u).split('/models/')[1].split(':')[0]}) Recibí ${n} documentos y tu pregunta: **${q}** [Plan de la nutricionista]`}]}}]}), {headers:{'content-type':'application/json'}}); }
  return realFetch(u, o); };
class St { constructor(sql){ this.sql = sql; this.a = []; } bind(...a){ this.a = a; return this; }
  all(){ return { results: sq.prepare(this.sql).all(...this.a) }; } first(){ return sq.prepare(this.sql).get(...this.a) || null; } run(){ sq.prepare(this.sql).run(...this.a); return {}; } }
const DB = { prepare: s => new St(s), batch: async ss => { sq.exec('BEGIN'); try { ss.forEach(s => s.run()); sq.exec('COMMIT'); } catch(e){ sq.exec('ROLLBACK'); throw e; } return []; } };
const TYPES = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
const ASSETS = { fetch: async req => { let p = decodeURIComponent(new URL(req.url).pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response('404', {status:404});
  return new Response(fs.readFileSync(f), { headers: {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'} }); } };
const env = { CLAVE: 'prueba', ASSETS, DB, GEMINI_API_KEY: 'falsa' };
http.createServer(async (q, s) => {
  const chunks = []; for await (const c of q) chunks.push(c);
  const req = new Request('http://localhost:' + PORT + q.url, { method: q.method, headers: q.headers, body: ['GET','HEAD'].includes(q.method) ? undefined : Buffer.concat(chunks) });
  const r = await W.fetch(req, env); s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(Buffer.from(await r.arrayBuffer()));
}).listen(PORT, () => console.log('listo', PORT));
