import test, { after, before } from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { createServer } from "node:http"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { contentSecurityPolicy, securityHeaders } from "../security-headers.mjs"

// Runs the built site against a local stand-in for the front API. Run "npm run build" first.
const root = fileURLToPath(new URL("../", import.meta.url))
const next = fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url))
const TOKEN = "test-token-that-must-stay-on-the-server"
const received = []
let api, apiUrl, open

const json = (res, status, body) => {
    res.writeHead(status, { "content-type": "application/json" })
    res.end(JSON.stringify(body))
}

async function freePort() {
    const probe = createServer().listen(0, "127.0.0.1")
    await new Promise((done) => probe.once("listening", done))
    const { port } = probe.address()
    await new Promise((done) => probe.close(done))
    return port
}

async function startSite(env) {
    const port = await freePort()
    const child = spawn(process.execPath, [next, "start", "-p", String(port), "-H", "127.0.0.1"], {
        cwd: root,
        env: {
            ...process.env, NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1",
            NEXT_PUBLIC_API_TOKEN: "", NEXT_PUBLIC_X_API_TOKEN: "", NEXT_PUBLIC_API_BASE_URL: "",
            DIGITALRAKSHAK_API_BASE_URL: apiUrl, DIGITALRAKSHAK_API_TOKEN: TOKEN, ...env,
        },
        stdio: "ignore",
    })
    const url = `http://127.0.0.1:${port}`
    for (let i = 0; i < 120; i++) {
        try {
            await fetch(`${url}/.well-known/security.txt`)
            return { url, stop: () => child.kill() }
        } catch {
            await new Promise((done) => setTimeout(done, 250))
        }
    }
    child.kill()
    throw new Error("The site did not start")
}

before(async () => {
    assert.ok(existsSync(`${root}/.next/BUILD_ID`), 'Run "npm run build" before the tests')
    api = createServer(async (req, res) => {
        let body = ""
        for await (const part of req) body += part
        received.push({ method: req.method, url: req.url, token: req.headers["x-api-token"], body })
        if (req.headers["x-api-token"] !== TOKEN) return json(res, 401, { status: false, message: "Invalid X-API-TOKEN" })
        if (req.url.startsWith("/api/v1/front/countries")) return json(res, 200, { status: true, message: "ok", data: [{ id: 2, name: "India from API" }] })
        if (req.url.startsWith("/api/v1/front/inquiry-options")) return json(res, 200, { status: true, message: "ok", data: [{ id: 9, name: "Option from API" }] })
        const sent = JSON.parse(body)
        if (sent.name === "invalid") return json(res, 422, { status: false, message: "Validation error", errors: { mobile_number: ["Not a valid number"] } })
        if (sent.name === "broken") return json(res, 500, { status: false, message: "SQLSTATE secret detail" })
        json(res, 201, { status: true, message: "Inquiry submitted", data: { id: 77, status: "new" } })
    }).listen(0, "127.0.0.1")
    await new Promise((done) => api.once("listening", done))
    apiUrl = `http://127.0.0.1:${api.address().port}`
    open = await startSite({})
})

after(() => {
    open?.stop()
    api?.close()
})

let visitor = 0
const inquire = (body, headers = {}) =>
    fetch(`${open.url}/api/inquiries`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${++visitor}`, ...headers },
        body: typeof body === "string" ? body : JSON.stringify(body),
    })

test("every kind of answer carries the security headers and noindex", async () => {
    for (const path of ["/", "/apis", "/api/countries", "/images/logo.png", "/a-page-that-does-not-exist"]) {
        const { headers } = await fetch(open.url + path)
        assert.match(headers.get("content-security-policy") ?? "", /default-src 'self'.*frame-ancestors 'none'/, path)
        assert.equal(headers.get("strict-transport-security"), "max-age=31536000", path)
        assert.equal(headers.get("x-content-type-options"), "nosniff", path)
        assert.equal(headers.get("x-frame-options"), "DENY", path)
        assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin", path)
        assert.match(headers.get("permissions-policy") ?? "", /camera=\(\)/, path)
        assert.equal(headers.get("x-robots-tag"), "noindex, nofollow", path)
        assert.equal(headers.get("x-powered-by"), null, path)
    }
})

test("pages ask search engines to stay away, on every page", async () => {
    for (const path of ["/", "/apis", "/policies", "/api-products"]) {
        const html = await (await fetch(open.url + path)).text()
        assert.match(html, /<meta name="robots" content="noindex, nofollow"/, path)
        assert.doesNotMatch(html, /content="index, follow"/, path)
    }
})

test("the policy allows eval only during development, and indexing only when asked", () => {
    assert.doesNotMatch(contentSecurityPolicy(), /unsafe-eval|\*/)
    assert.match(contentSecurityPolicy({ development: true }), /unsafe-eval/)
    assert.ok(!securityHeaders({ indexable: true }).some((header) => header.key === "X-Robots-Tag"))
})

test("the lists and the form go through the server with the token", async () => {
    assert.equal((await (await fetch(`${open.url}/api/countries`)).json()).data[0].name, "India from API")
    assert.equal((await (await fetch(`${open.url}/api/inquiry-options?platform=com&type=business`)).json()).data[0].name, "Option from API")
    const answer = await inquire({ name: "Asha", type: "business" })
    assert.equal(answer.status, 201)
    assert.equal((await answer.json()).data.id, 77)
    assert.ok(received.length >= 3 && received.every((call) => call.token === TOKEN))
    assert.deepEqual(JSON.parse(received.at(-1).body), { name: "Asha", type: "business" })
})

test("field errors reach the form, internal errors do not", async () => {
    const invalid = await inquire({ name: "invalid" })
    assert.equal(invalid.status, 422)
    assert.deepEqual((await invalid.json()).errors.mobile_number, ["Not a valid number"])
    const broken = await inquire({ name: "broken" })
    assert.equal(broken.status, 502)
    assert.doesNotMatch(await broken.text(), /SQLSTATE/)
})

test("the form refuses other sites, oversized and unreadable messages, and floods", async () => {
    assert.equal((await inquire({ name: "x" }, { origin: "https://evil.example" })).status, 403)
    assert.equal((await inquire({ name: "x" }, { origin: "null" })).status, 403)
    assert.equal((await inquire({ name: "x" }, { origin: open.url })).status, 201)
    assert.equal((await inquire({ name: "x".repeat(21_000) })).status, 413)
    assert.equal((await inquire("not json")).status, 400)
    assert.equal((await inquire("[]")).status, 400)
    const flood = []
    for (let i = 0; i < 8; i++) flood.push((await inquire({ name: "x" }, { "x-forwarded-for": "10.9.9.9" })).status)
    assert.deepEqual(flood, [201, 201, 201, 201, 201, 201, 429, 429])
})

test("browser code holds no token, secret or direct call to the front API", () => {
    const folder = `${root}/.next/static`
    for (const name of readdirSync(folder, { recursive: true }).map(String).filter((file) => file.endsWith(".js"))) {
        // The API reference shows the X-API-TOKEN header name and the endpoint addresses as text
        assert.ok(!/NEXT_PUBLIC_[A-Z_]*(TOKEN|SECRET|KEY)|["'`]\/api\/v1\/front\//.test(readFileSync(`${folder}/${name}`, "utf8")), name)
    }
    const source = readdirSync(`${root}/src`, { recursive: true }).map(String).filter((file) => file.endsWith(".js"))
    const readers = source.filter((file) => /NEXT_PUBLIC_[A-Z_]*(TOKEN|SECRET|KEY)/.test(readFileSync(`${root}/src/${file}`, "utf8")))
    assert.deepEqual(readers.map((file) => file.replaceAll("\\", "/")), ["lib/frontApi.js"])
    assert.match(readFileSync(`${root}/src/lib/frontApi.js`, "utf8"), /^import 'server-only'/)
})

test("zod is only used through src/lib/zod.js, which keeps it from using eval", () => {
    const source = readdirSync(`${root}/src`, { recursive: true }).map(String).filter((file) => file.endsWith(".js"))
    const users = source.filter((file) => /from ['"]zod['"]/.test(readFileSync(`${root}/src/${file}`, "utf8")))
    assert.deepEqual(users.map((file) => file.replaceAll("\\", "/")), ["lib/zod.js"])
    assert.match(readFileSync(`${root}/src/lib/zod.js`, "utf8"), /jitless: true/)
})

test("security.txt is valid and has not expired", async () => {
    const answer = await fetch(`${open.url}/.well-known/security.txt`)
    const text = await answer.text()
    assert.equal(answer.status, 200)
    assert.match(answer.headers.get("content-type"), /text\/plain/)
    assert.match(text, /^Contact: mailto:support@digitalrakshak\.com$/m)
    assert.match(text, /^Policy: https:\/\/www\.digitalrakshak\.com\/responsible-disclosure$/m)
    const expires = new Date(text.match(/^Expires: (\S+)$/m)[1])
    assert.ok(expires > new Date(), "renew the Expires line in public/.well-known/security.txt")
    assert.ok(expires - Date.now() < 366 * 864e5, "Expires must be less than a year away")
})
