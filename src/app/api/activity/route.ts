import { importSchema, requestSchema } from "../../../lib/activity"
import { importActivity, ImportError } from "../../../lib/github"

export const runtime = "nodejs"
export const maxDuration = 25
let active = 0
let cooldownUntil = 0

function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } })
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin")
  if (origin && origin !== new URL(request.url).origin) return reply({ code: "invalid_origin" }, 403)
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return reply({ code: "invalid_media_type" }, 415)
  }
  const reader = request.body?.getReader()
  if (!reader) return reply({ code: "invalid_input" }, 400)
  let input: unknown
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true })
    let length = 0
    let body = ""
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      length += value.byteLength
      if (length > 4096) return reply({ code: "request_too_large" }, 413)
      body += decoder.decode(value, { stream: true })
    }
    input = JSON.parse(body + decoder.decode())
  } catch { return reply({ code: "invalid_input" }, 400) }
  finally { void reader.cancel().catch(() => {}); reader.releaseLock() }

  const parsed = requestSchema.safeParse(input)
  if (!parsed.success) return reply({ code: "invalid_input", field: parsed.error.issues[0]?.path[0] }, 400)
  const wait = Math.ceil((cooldownUntil - Date.now()) / 1000)
  if (wait > 0 || active >= 2) return reply({ code: "rate_limit", retryAfterSeconds: Math.max(5, wait) }, 429)

  active++
  try {
    const result = importSchema.parse(await importActivity(parsed.data, request.signal))
    if (result.coverage.retryAfterSeconds) cooldownUntil = Date.now() + result.coverage.retryAfterSeconds * 1000
    return reply(result)
  } catch (error) {
    if (!(error instanceof ImportError)) return reply({ code: "upstream_failure" }, 502)
    if (error.retryAfterSeconds) cooldownUntil = Date.now() + error.retryAfterSeconds * 1000
    return reply({ code: error.code, retryAfterSeconds: error.retryAfterSeconds }, error.status)
  } finally { active-- }
}
