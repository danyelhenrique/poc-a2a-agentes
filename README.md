# Agentes cooperando por A2A

Um orquestrador descobre agentes, planeja com LLM e delega.

```mermaid
flowchart LR
  U[Pedido] --> O[Orquestrador + LLM]
  O --> D[Agent cards]
  O --> A[triagem]
  O --> B[resumo]
  O --> C[atendimento]
```

## Funcionalidades

- Descoberta por agent card
- `message/send` e `tasks/get` em JSON-RPC
- Planejamento por LLM restrito às habilidades descobertas
- Falha de um agente não derruba os demais
- Rastro com tempo por etapa e contexto compartilhado

## Como rodar

Variáveis em [.env.example](.env.example). A IA usa qualquer API compatível com OpenAI (Ollama: `LLM_BASE_URL=http://localhost:11434/v1`).

```bash
npm install
npm test
npm start -- "Fui cobrado duas vezes"
```

## Tela (React com Module Federation (Webpack 5))

```bash
npm run gateway
cd web && npm install
npm run dev:remote   # em um terminal
npm run dev:shell    # em outro: http://localhost:5300
```

## Plataformas conectadas

- **Microfrontends**: o shell (porta 5300) carrega o painel do remote (porta 5301)
- **Azure AI Foundry ou APIM para o LLM**: basta ajustar `LLM_BASE_URL` e `APIM_SUBSCRIPTION_KEY`

Os conectores de Azure, Microsoft Graph e Databricks estão prontos para receber credenciais e **não foram testados contra os serviços reais**.

## Limites

É um subconjunto do protocolo, sem streaming nem tarefas longas. As tarefas ficam em memória e os agentes rodam no mesmo processo na demonstração.
