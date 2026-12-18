import { mount } from 'svelte'
import App from './App.svelte'
import { updates } from './lib/pwa/update.svelte.ts'
import './app.css'

const target = document.getElementById('app')
if (!target) throw new Error('Elemento #app não encontrado')

// Registra o service worker depois de a página carregar, para não disputar a rede com o jogo.
const watcher = updates
if (watcher) window.addEventListener('load', () => void watcher.start(document), { once: true })

export default mount(App, { target })
