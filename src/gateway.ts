import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { agent, discover } from './a2a.js';
import { orchestrate } from './orchestrator.js';
import { classificar, responder, resumir } from './skills.js';

const token = process.env.A2A_TOKEN ?? crypto.randomUUID();
const servers = [agent('triagem', 'classificar', classificar, token), agent('resumo', 'resumir', resumir, token), agent('atendimento', 'responder', responder, token)];
const urls = await Promise.all(servers.map((s) => new Promise<string>((ok) =>
  s.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${(s.address() as AddressInfo).port}`)))));

createServer(async (req, res) => {
  const send = (code: number, data: unknown) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(data));
  try {
    if (req.url === '/agents') return void send(200, (await discover(urls)).map((a) => a.card));
    if (req.method !== 'POST' || req.url !== '/orchestrate' || req.headers['content-type'] !== 'application/json') return void send(404, { error: 'não encontrado' });
    let s = '';
    for await (const d of req) { s += d; if (s.length > 5000) return void send(413, { error: 'corpo grande demais' }); }
    send(200, await orchestrate(urls, token, String(JSON.parse(s).request)));
  } catch {
    send(422, { error: 'requisição inválida' });
  }
}).listen(4200, '127.0.0.1', () => console.log('http://127.0.0.1:4200'));
