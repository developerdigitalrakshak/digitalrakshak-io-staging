import test from "node:test"
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"

/**
 * The site may only say what the company can show evidence for.
 */
const root = new URL("../", import.meta.url)
const sources = ["src"].flatMap((folder) =>
    readdirSync(new URL(folder, root), { recursive: true })
        .map((name) => `${folder}/${String(name).replaceAll("\\", "/")}`)
        .filter((name) => /\.(jsx?|json)$/.test(name))
)
const read = (file) => readFileSync(new URL(file, root), "utf8")

const claims = [
    ["an ISO certificate", /ISO[ /-]*(IEC)?[ :/-]*(27001|27018|9001)|ISO[ -]?(certified|compliant)/i],
    ["a SOC 2 report", /SOC[ -]*2|AICPA/i],
    ["a RBI, UIDAI, SEBI or CERT-In approval", /(RBI|UIDAI|SEBI|IRDAI|NPCI|CERT-In)[ -]+(licen[sc]ed|approved|certified|empanel|compliant|regulatory guidelines)/i],
    ["a law or sector standard as a badge", /(GDPR|CCPA|HIPAA|PCI[ -]DSS|FCRA|DPDPA?)[ -]+(compliant|certified|aligned)|iBeta/i],
    ["a fixed uptime or accuracy figure", /\b9\d\.\d+ ?%/],
    ["a guaranteed uptime", /100% (verification )?uptime|guaranteed? (enterprise )?(uptime|SLA)|uptime (SLA|guarantee)/i],
    ["bank-grade or military-grade security", /(bank|military)[ -]grade/i],
    ["perfect security", /zero data leak|100% secure|zero false/i],
    ["invented track record figures", /(client|customer) (satisfaction|retention)\b|client success\b|\bsuccess rate\b|our track record|unblemished|\d+\+? years (exp\.?|experience)['"<]/i],
    ["encryption strength the company has not shown", /(128|256)-bit|bank-level|fully compliant with/i],
    ["customers that are not confirmed", /trusted by (leading|top|industry|\d)|\d+\+ (clients|customers|organi[sz]ations)/i],
]

for (const [name, pattern] of claims) {
    test(`the site does not claim ${name}`, () => {
        const found = []
        for (const file of sources) {
            read(file).split("\n").forEach((line, index) => {
                if (pattern.test(line)) found.push(`${file}:${index + 1} ${line.trim().slice(0, 140)}`)
            })
        }
        assert.deepEqual(found, [])
    })
}

test("certificate artwork is not shipped", () => {
    const pictures = readdirSync(new URL("public", root), { recursive: true }).map(String)
    assert.deepEqual(pictures.filter((name) => /iso-?27001|soc-?2|aicpa|iso-cert/i.test(name)), [])
})

test("the claims list catches the sentences it was written for", () => {
    const old = [
        "ISO 27001 Certified & Bank-Grade Security", "SOC-2 Type II", "Certified compliance with RBI regulatory guidelines",
        "99.99% Uptime SLA", "Full HIPAA compliant hosting", "Trusted by leading organizations", "Trusted by 500+ organizations worldwide",
    ]
    for (const sentence of old) assert.ok(claims.some(([, pattern]) => pattern.test(sentence)), sentence)
})
