import type { Skill } from './a2a.js';
import { llm, llmOn } from './llm.js';

export const classificar: Skill = (t) =>
  llmOn() ? llm('Responda só com: acesso, cobranca ou outro.', t) : t.includes('senha') ? 'acesso' : 'outro';

export const resumir: Skill = (t) => (llmOn() ? llm('Resuma em uma frase.', t) : t.slice(0, 80));

export const responder: Skill = (t) =>
  llmOn() ? llm('Escreva uma resposta curta e cordial ao cliente. Não prometa prazos.', t) : 'Recebemos seu chamado e vamos analisar.';
