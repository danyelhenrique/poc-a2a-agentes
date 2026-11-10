import { lazy, Suspense, Component } from 'react';
import { createRoot } from 'react-dom/client';

const Painel = lazy(() => import('agentes/Painel'));

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p className="err">Microfrontend de agentes indisponível.</p> : this.props.children; }
}

createRoot(document.getElementById('root')).render(
  <>
    <h1>Central de atendimento</h1>
    <Boundary><Suspense fallback={<p>Carregando...</p>}><Painel /></Suspense></Boundary>
  </>,
);
