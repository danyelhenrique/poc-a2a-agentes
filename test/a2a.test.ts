import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { agent, call, delegate } from '../src/a2a.js';
import { orchestrate } from '../src/orchestrator.js';

test('descobre o agente certo e delega', async () => {
  const servers = [
    agent('triagem', 'classificar', (t) => (t.includes('senha') ? 'acesso' : 'outro'), 's3'),
    agent('resumo', 'resumir', (t) => t.slice(0, 10), 's3'),
  ];
  const urls = await Promise.all(servers.map((s) => new Promise<string>((ok) =>
    s.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${(s.address() as AddressInfo).port}`)))));
  assert.equal(await delegate(urls, 'classificar', 'esqueci a senha', 's3'), 'acesso');
  await assert.rejects(delegate(urls, 'classificar', 'x', 'errado'), /401/);
  await assert.rejects(delegate(urls, 'traduzir', 'x', 's3'), /nenhum agente/);
  servers.forEach((s) => s.close());
});

test('orquestra, isola falhas e consulta a tarefa', async () => {
  const servers = [agent('a', 'classificar', () => 'acesso', 't'), agent('b', 'quebrado', () => { throw new Error('x'); }, 't')];
  const urls = await Promise.all(servers.map((s) => new Promise<string>((ok) =>
    s.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${(s.address() as AddressInfo).port}`)))));
  const { trace } = await orchestrate(urls, 't', 'oi');
  assert.equal(trace[0]!.output, 'acesso');
  assert.match(trace[1]!.error!, /falhou/);
  const task = await call(urls[0]!, 't', 'message/send', { message: { parts: [{ kind: 'text', text: 'oi' }] } });
  assert.equal((await call(urls[0]!, 't', 'tasks/get', { id: task.id })).status.state, 'completed');
  servers.forEach((s) => s.close());
});
