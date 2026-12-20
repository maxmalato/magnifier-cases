// Worker de entrada: cria salas, mostra o resumo pelo código e encaminha cada conexão para o
// Durable Object da sala. O próprio Worker serve o site (apps/web/dist); só /api/* chega aqui.
// Nenhuma resposta leva dado da partida: o servidor só envia PublicView, pela sala.
import { codeFromBytes, normalizeCode, RateLimiter } from '@magnifier-cases/kit'
import { PROTOCOL_ID, roomConfigAllowed } from '@magnifier-cases/protocol'
import { magnifierCases } from './definition.ts'
import { hashToken, newToken } from './tokens.ts'

export { Room } from './room.ts'

/**
 * Tentativas por minuto e por endereço (dificulta adivinhar códigos de sala). Os valores vêm das
 * vars do Worker (wrangler.jsonc: 10 salas criadas e 60 consultas); só o servidor dos testes de
 * ponta a ponta usa valores maiores, porque ali todos os aparelhos simulados saem do mesmo
 * endereço. Valor ausente ou inválido volta ao padrão.
 */
const DEFAULT_LIMITS = { create: 10, lookup: 60 } as const
let limiters: { create: RateLimiter; lookup: RateLimiter } | null = null

function limitersOf(env: Env) {
  const count = (value: string | undefined, fallback: number) => {
    const n = Number(value)
    return Number.isInteger(n) && n > 0 ? n : fallback
  }
  limiters ??= {
    create: new RateLimiter(count(env.ROOM_CREATE_LIMIT, DEFAULT_LIMITS.create), 60_000),
    lookup: new RateLimiter(count(env.ROOM_LOOKUP_LIMIT, DEFAULT_LIMITS.lookup), 60_000),
  }
  return limiters
}

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
}

/** Endereço só para o limite de tentativas, em memória; nunca é gravado nem registrado. */
function clientKey(request: Request): string {
  return request.headers.get('CF-Connecting-IP') ?? 'local'
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url)
    const path = url.pathname
    const now = Date.now()

    if (path === '/api/health') return json({ ok: true, protocol: PROTOCOL_ID })

    // criar sala: POST /api/rooms { config: { level, daily?, theme? }, table?: true }
    // Com table, quem cria é a mesa (tela grande): recebe o token dela, que só ela conhece.
    if (path === '/api/rooms') {
      if (request.method !== 'POST') return json({ error: 'methodNotAllowed' }, 405)
      if (!limitersOf(env).create.allow(clientKey(request), now))
        return json({ error: 'tooManyRequests' }, 429)
      const body = (await request.json().catch(() => null)) as {
        config?: unknown
        table?: unknown
      } | null
      // a definição do jogo confere também se o caso existe (v1.4)
      const config = magnifierCases.parseConfig(body?.config)
      // desafio do dia (v1.3): a data do aparelho só vale de ontem a amanhã (UTC)
      if (!config || !roomConfigAllowed(config, now)) return json({ error: 'invalidConfig' }, 400)
      const tableToken = body?.table === true ? newToken() : null
      const tableHash = tableToken ? await hashToken(tableToken) : null
      for (let attempt = 0; attempt < 5; attempt++) {
        const code = codeFromBytes(crypto.getRandomValues(new Uint8Array(6)))
        const stub = env.ROOMS.get(env.ROOMS.idFromName(code))
        if (await stub.init(code, config, tableHash)) {
          return json(tableToken ? { code, tableToken } : { code }, 201)
        }
      }
      return json({ error: 'tryAgain' }, 503)
    }

    // sala existente: GET /api/rooms/CODIGO (resumo) e /api/rooms/CODIGO/ws (conexão)
    const match = /^\/api\/rooms\/([^/]+)(\/ws)?$/.exec(path)
    if (match) {
      if (!limitersOf(env).lookup.allow(clientKey(request), now))
        return json({ error: 'tooManyRequests' }, 429)
      const code = normalizeCode(decodeURIComponent(match[1] ?? ''))
      if (!code) return json({ error: 'notFound' }, 404)
      const stub = env.ROOMS.get(env.ROOMS.idFromName(code))
      if (match[2]) return stub.fetch(request)
      const info = await stub.info()
      return info ? json(info) : json({ error: 'notFound' }, 404)
    }

    return json({ error: 'notFound' }, 404)
  },
} satisfies ExportedHandler<Env>
