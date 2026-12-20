<script lang="ts">
  // Ícones simples em SVG (traço), sempre decorativos: o texto ao lado diz o que é.
  const paths = {
    clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 7v5l3 2',
    search: 'M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM20 20l-4-4',
    chat: 'M4 5h16v11H9l-5 4z',
    arrow: 'M5 12h14M13 6l6 6-6 6',
    check: 'M5 12l5 5L20 7',
    book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11',
    pointer: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6z',
    'sound-on': 'M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',
    'sound-off': 'M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6',
    // características das fichas (nova dinâmica): sempre ao lado do nome, nunca sozinhos
    hat: 'M3 17h18M7 17c0-6 2-9 5-9s5 3 5 9',
    glasses: 'M3 13a3 3 0 1 0 6 0a3 3 0 1 0-6 0M15 13a3 3 0 1 0 6 0a3 3 0 1 0-6 0M9 13h6',
    animal:
      'M12 13c-3 0-5 3-5 5s2 2 5 2s5 0 5-2s-2-5-5-5zM6 11a1.5 1.5 0 1 0 .01 0M9.5 7a1.5 1.5 0 1 0 .01 0M14.5 7a1.5 1.5 0 1 0 .01 0M18 11a1.5 1.5 0 1 0 .01 0',
    wheels: 'M4 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0M14 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0M7 17l4-8h4l2 8',
    'dirt-hands': 'M12 20v-8M12 12c0-4-3-6-7-6c0 4 3 6 7 6zM12 12c0-3 2-5 6-5c0 3-2 5-6 5zM6 20h12',
    apron: 'M9 3h6M9 3v4l-4 3v11h14V10l-4-3V3M9 14h6',
    bag: 'M5 9h14v11H5zM9 9V6a3 3 0 0 1 6 0v3',
    bow: 'M12 12L5 7v10zM12 12l7-5v10z',
    'reach-high': 'M12 21V4M6 10l6-6l6 6',
    roof: 'M3 11l9-7l9 7M6 10v10h12V10',
    'food-smell': 'M4 14h16v5H4zM8 11c0-2 2-2 2-4M14 11c0-2 2-2 2-4',
    books: 'M4 5h7v14H4zM13 5h7v14h-7z',
    noisy: 'M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12',
    grass: 'M3 20h18M6 20l1-7M10 20l1-10M14 20l1-7M18 20l1-10',
    water: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
    benches: 'M4 11h16M6 11v7M18 11v7M4 8h16M4 15h16',
    // v1.4: características do acampamento (hat, glasses, animal, bag, reach-high, water e roof
    // repetem os desenhos do bolo)
    boots: 'M7 3h6v9l5 2a2 2 0 0 1 2 2v4H7zM7 16h13',
    binoculars:
      'M3 16a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M14 16a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M4 14l2-8h3l1 8M20 14l-2-8h-3l-1 8M10 11h4',
    whistle: 'M8 9h12v4h-7a5 5 0 1 1-5-4zM8 13.5h.01M3 4c2 0 3 2 3 4',
    muddy:
      'M9 3c2 0 3 2 3 5s-1 4-3 4s-3-1-3-4s1-5 3-5zM7 16c0-1 1-1.5 2-1.5s2 .5 2 1.5s-1 1.5-2 1.5s-2-.5-2-1.5zM3 21c2-1.5 4-1.5 6 0s4 1.5 6 0s4-1.5 6 0',
    smoke: 'M4 20h16M8 17c-2-2 2-4 0-6s2-4 0-6M13 17c-2-2 2-4 0-6s2-4 0-6M18 17c-2-2 2-4 0-6',
    sand: 'M3 19c3-5 6-7 9-7s6 2 9 7zM8 16h.01M12 15h.01M16 16h.01M10 18h.01M14 18h.01',
    leaves: 'M5 19C5 10 11 5 19 5c0 8-5 14-14 14zM5 19l9-9',
    stones: 'M3 19l2-5 4-1 3 3 1 3zM12 19l2-6 4-2 3 4v4z',
    wood: 'M6 7h12a3 5 0 0 1 0 10H6M6 7a3 5 0 0 0 0 10a3 5 0 0 0 0-10zM6 10.5a1 1.5 0 1 0 0 3a1 1.5 0 1 0 0-3z',
    // enigmas no mapa (v1.2): caixa trancada e bilhete rasgado
    lock: 'M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3M12 14.5v2.5',
    note: 'M6 3h12v8l-2 1.5-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5zM6 14l2 1.5 2-1.5 2 1.5 2-1.5 2 1.5 2-1.5V21H6zM9 6.5h6M9 18h6',
    // símbolos do cadeado (v1.2): sempre ao lado do nome, nunca sozinhos
    'symbol-cake':
      'M4 20h16M5 20v-6h14v6M7 14v-3h10v3M5 17c2 1 3-1 4.7 0s3 1 4.6 0s3-1 4.7 0M12 11V8M12 3.5c1.2 1.3 1.2 2.6 0 3.5c-1.2-.9-1.2-2.2 0-3.5z',
    'symbol-candle':
      'M8 21h8M10 21V10h4v11M12 10V8M12 3c1.6 1.8 1.6 3.3 0 4.5c-1.6-1.2-1.6-2.7 0-4.5z',
    'symbol-star': 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
    'symbol-moon': 'M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z',
    'symbol-flower':
      'M9.5 6.5a2.5 2.5 0 1 0 5.0 0a2.5 2.5 0 1 0 -5.0 0M9.5 17.5a2.5 2.5 0 1 0 5.0 0a2.5 2.5 0 1 0 -5.0 0M4.0 12a2.5 2.5 0 1 0 5.0 0a2.5 2.5 0 1 0 -5.0 0M15.0 12a2.5 2.5 0 1 0 5.0 0a2.5 2.5 0 1 0 -5.0 0M10.5 12a1.5 1.5 0 1 0 3.0 0a1.5 1.5 0 1 0 -3.0 0',
    'symbol-balloon':
      'M12 3c3 0 5.5 2.7 5.5 6.2S15 16 12 16s-5.5-3.3-5.5-6.8S9 3 12 3zM11 16h2l-1 1.5zM12 17.5c0 1.5-1.5 2-1 3.5',
    // v1.4: símbolos do cadeado do acampamento (estrela e lua repetem os do bolo)
    'symbol-leaf': 'M12 2c4 3 6 7 6 11a6 6 0 0 1-12 0c0-4 2-8 6-11zM12 7v15M12 12l3-2M12 16l-3-2',
    'symbol-fish': 'M2 12c3-4 6-5 9-5s5 2 6 5c-1 3-3 5-6 5s-6-1-9-5zM17 12l5-4v8zM12.5 10.5h.01',
    'symbol-tent': 'M3 20L12 4l9 16zM9 20l3-6 3 6',
    'symbol-pinecone':
      'M12 3c3.5 2 5 5.5 5 9s-2 7-5 7s-5-3.5-5-7s1.5-7 5-9zM8.5 8.5l7 7M15.5 8.5l-7 7M7.2 12.5l4 4M16.8 12.5l-4 4M12 19v2',
    // v1.3: maleta de evidências, selo "Caso provado" e desafio do dia
    case: 'M4 8h16v11H4zM9 8V6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 13h7M13 13h7M11 12h2v3h-2z',
    seal: 'M12 3a6 6 0 1 0 0 12a6 6 0 0 0 0-12zM9.5 9l1.8 1.8 3.2-3.3M8.5 14.2L7 21l5-2.5 5 2.5-1.5-6.8',
    calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M10 14h4v3h-4z',
  } as const

  let { name, size = 24 }: { name: keyof typeof paths; size?: number } = $props()
</script>

<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
  <path
    d={paths[name]}
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  />
</svg>
