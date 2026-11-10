import { useState } from 'react';

export default function Painel() {
  const [request, setRequest] = useState('Fui cobrado duas vezes');
  const [trace, setTrace] = useState([]);
  const [error, setError] = useState('');

  async function submit(e) {
    e.preventDefault();
    setError('');
    const res = await fetch('/api/orchestrate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ request }) }).catch(() => null);
    if (res?.ok) setTrace((await res.json()).trace);
    else setError('gateway indisponível');
  }

  return (
    <section>
      <h2>Agentes</h2>
      <form onSubmit={submit}>
        <input className="wide" value={request} onChange={(e) => setRequest(e.target.value)} aria-label="Pedido" />
        <button>Enviar aos agentes</button>
      </form>
      <p className="err">{error}</p>
      <ol>{trace.map((t) => <li key={t.skill}><b>{t.skill}</b>: {t.output ?? t.error} <small>({t.ms} ms)</small></li>)}</ol>
    </section>
  );
}
