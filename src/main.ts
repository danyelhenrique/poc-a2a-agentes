import type { AddressInfo } from 'node:net';
import { agent } from './a2a.js';
import { orchestrate } from './orchestrator.js';
import { classificar, responder, resumir } from './skills.js';

const token = process.env.A2A_TOKEN ?? crypto.randomUUID();
const servers = [agent('triagem', 'classificar', classificar, token), agent('resumo', 'resumir', resumir, token), agent('atendimento', 'responder', responder, token)];
const urls = await Promise.all(servers.map((s) => new Promise<string>((ok) =>
  s.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${(s.address() as AddressInfo).port}`)))));

console.log(await orchestrate(urls, token, process.argv[2] ?? 'Esqueci minha senha e não consigo entrar'));
servers.forEach((s) => s.close());
