import { randomUUID } from 'node:crypto';
import { delegate, discover } from './a2a.js';
import { llm, llmOn } from './llm.js';

// O LLM só escolhe entre habilidades descobertas; o que sair disso é descartado
export async function plan(request: string, available: string[]): Promise<string[]> {
  if (!llmOn()) return available;
  const out = await llm(`Escolha, em ordem, as habilidades necessárias entre: ${available.join(', ')}. Responda só com os nomes separados por vírgula.`, request);
  const chosen = out.split(',').map((s) => s.trim().toLowerCase()).filter((s) => available.includes(s));
  return chosen.length ? [...new Set(chosen)] : available;
}

export async function orchestrate(urls: string[], token: string, request: string) {
  const contextId = randomUUID();
  const available = (await discover(urls)).flatMap((a) => a.card.skills.map((s: any) => s.id as string));
  const trace: { skill: string; ms: number; output?: string; error?: string }[] = [];
  for (const skill of await plan(request, available)) {
    const start = Date.now();
    try {
      trace.push({ skill, output: await delegate(urls, skill, request, token, contextId), ms: Date.now() - start });
    } catch (e) {
      trace.push({ skill, error: (e as Error).message, ms: Date.now() - start });
    }
  }
  return { contextId, trace };
}
