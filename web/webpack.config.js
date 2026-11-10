const path = require('node:path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const { ModuleFederationPlugin } = require('webpack').container;

const shared = { react: { singleton: true }, 'react-dom': { singleton: true } };

module.exports = ({ app }) => {
  const remote = app === 'remote';
  return {
    mode: 'development',
    devtool: false,
    entry: `./${app}/index.js`,
    output: { path: path.resolve(__dirname, 'dist', app), publicPath: 'auto', clean: true },
    resolve: { extensions: ['.js', '.jsx'] },
    module: { rules: [{ test: /\.jsx?$/, exclude: /node_modules/, loader: 'esbuild-loader', options: { loader: 'jsx', jsx: 'automatic' } }] },
    plugins: [
      new ModuleFederationPlugin(remote
        ? { name: 'agentes', filename: 'remoteEntry.js', exposes: { './Painel': './remote/Painel.jsx' }, shared }
        : { name: 'shell', remotes: { agentes: `agentes@${process.env.REMOTE_URL ?? 'http://localhost:5301'}/remoteEntry.js` }, shared }),
      new HtmlWebpackPlugin({ template: './index.html' }),
    ],
    devServer: {
      port: remote ? 5301 : 5300,
      headers: { 'Access-Control-Allow-Origin': 'http://localhost:5300', ...(remote && { 'Cross-Origin-Resource-Policy': 'cross-origin' }) },
      proxy: [{ context: ['/api'], target: 'http://127.0.0.1:4200', pathRewrite: { '^/api': '' } }],
    },
  };
};
