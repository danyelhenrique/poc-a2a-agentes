import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';

export type Skill = (text: string) => string | Promise<string>;
export interface Task { id: string; contextId: string; status: { state: 'completed' | 'failed' }; artifacts: { parts: { kind: 'text'; text: string }[] }[] }

// Subconjunto do A2A: agent card, message/send (devolve uma Task) e tasks/get
export function agent(name: string, skill: string, run: Skill, token: string) {
  const tasks = new Map<string, Task>();
  return createServer((req, res) => {
    const send = (status: number, body: unknown) => res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
    if (req.method === 'GET' && req.url === '/.well-known/agent-card.json')
      return void send(200, { name, version: '0.2.0', skills: [{ id: skill }] });
    if (req.headers.authorization !== `Bearer ${token}`) return void send(401, { error: 'não autorizado' });
    let body = '';
    req.on('data', (d) => { body += d; if (body.length > 10_000) req.destroy(); });
    req.on('end', async () => {
      try {
        const rpc = JSON.parse(body);
        const reply = (data: object) => send(200, { jsonrpc: '2.0', id: rpc.id, ...data });
        if (rpc.method === 'tasks/get') {
          const task = tasks.get(rpc.params.id);
          return reply(task ? { result: task } : { error: { code: -32001, message: 'tarefa não encontrada' } });
        }
        if (rpc.method !== 'message/send') return reply({ error: { code: -32601, message: 'método desconhecido' } });
        const input = String(rpc.params.message.parts[0].text);
        const task: Task = { id: randomUUID(), contextId: rpc.params.message.contextId ?? randomUUID(), status: { state: 'completed' }, artifacts: [] };
        try {
          task.artifacts = [{ parts: [{ kind: 'text', text: await run(input) }] }];
        } catch {
          task.status.state = 'failed';
        }
        tasks.set(task.id, task);
        if (tasks.size > 1000) tasks.delete(tasks.keys().next().value!);
        reply({ result: task });
      } catch {
        send(400, { error: 'requisição inválida' });
      }
    });
  });
}

export async function call(url: string, token: string, method: string, params: object): Promise<any> {
  const res = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(60_000) });
  const data: any = await res.json();
  if (!data.result) throw new Error(`A2A ${res.status}: ${data.error?.message ?? data.error}`);
  return data.result;
}

export async function discover(urls: string[]) {
  return Promise.all(urls.map(async (url) => ({ url, card: (await (await fetch(`${url}/.well-known/agent-card.json`)).json()) as any })));
}

export async function delegate(urls: string[], skill: string, text: string, token: string, contextId: string = randomUUID()): Promise<string> {
  const found = (await discover(urls)).find((a) => a.card.skills.some((s: any) => s.id === skill));
  if (!found) throw new Error(`nenhum agente sabe: ${skill}`);
  const task: Task = await call(found.url, token, 'message/send', { message: { role: 'user', messageId: randomUUID(), contextId, parts: [{ kind: 'text', text }] } });
  if (task.status.state !== 'completed') throw new Error(`tarefa falhou em ${found.card.name}`);
  return task.artifacts[0]!.parts[0]!.text;
}
