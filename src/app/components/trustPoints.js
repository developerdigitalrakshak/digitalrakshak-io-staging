/**
 * The five statements under "Built with Trust" on the home page and in the footer.
 * They describe how the service works. Do not add a certificate, standard or law here
 * unless the company holds current evidence for it (tests/claims.test.mjs checks this).
 */
const line = { fill: "none", strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" }

export const trustPoints = [
  {
    title: "Encrypted in Transit",
    text: "HTTPS on every page and API call",
    fill: "#2563eb",
    stroke: "#93c5fd",
    mark: "#ffffff",
    round: true,
    icon: (
      <>
        <path d="M25 30v-3.5a7 7 0 0 1 14 0V30" {...line} />
        <rect x="22" y="30" width="20" height="14" rx="3" {...line} />
      </>
    ),
  },
  {
    title: "Role-Based Access",
    text: "People see only what their role needs",
    fill: "#1e3a8a",
    stroke: "#3b82f6",
    mark: "#ffffff",
    round: true,
    icon: (
      <>
        <circle cx="32" cy="25" r="6" {...line} />
        <path d="M20 44c1.5-7 6-10 12-10s10.5 3 12 10" {...line} />
      </>
    ),
  },
  {
    title: "Consent-Based Checks",
    text: "Permission is part of the process",
    fill: "rgba(250, 204, 21, 0.12)",
    stroke: "#facc15",
    mark: "#fde047",
    icon: <path d="M23 32l6 6 12-13" {...line} />,
  },
  {
    title: "Recorded Activity",
    text: "Key actions are kept in a log",
    fill: "rgba(132, 204, 22, 0.12)",
    stroke: "#84cc16",
    mark: "#a3e635",
    icon: <path d="M24 24h16M24 32h16M24 40h9" {...line} />,
  },
  {
    title: "Privacy Requests",
    text: "A named contact for your data",
    fill: "rgba(248, 113, 113, 0.12)",
    stroke: "#f87171",
    mark: "#fca5a5",
    icon: (
      <>
        <rect x="21" y="23" width="22" height="17" rx="3" {...line} />
        <path d="M22 25l10 8 10-8" {...line} />
      </>
    ),
  },
]

export function TrustIcon({ point, className }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {point.round ? (
        <circle cx="32" cy="32" r="29" fill={point.fill} stroke={point.stroke} strokeWidth="1.5" />
      ) : (
        <path
          d="M32 6L12 14v15c0 13.5 8.5 24.5 20 29 11.5-4.5 20-15.5 20-29V14L32 6z"
          fill={point.fill}
          stroke={point.stroke}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      <g stroke={point.mark}>{point.icon}</g>
    </svg>
  )
}
