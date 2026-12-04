// Generates the animated architecture diagrams of the README (system.svg, investigation-journey.svg).
// Usage, from the repo root: node docs/architecture/generate.mjs docs/architecture
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const out = process.argv[2] ?? 'docs/architecture';
mkdirSync(out, { recursive: true });

const FONT = "'Segoe UI', Inter, -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const C = {
  client: { fill: '#E8F1FF', stroke: '#3B82F6', text: '#1E3A8A' },
  api: { fill: '#F1ECFF', stroke: '#7C3AED', text: '#4C1D95' },
  queue: { fill: '#FFF1F2', stroke: '#E11D48', text: '#881337' },
  worker: { fill: '#FFF4E5', stroke: '#F59E0B', text: '#78350F' },
  db: { fill: '#E7F8F0', stroke: '#10B981', text: '#064E3B' },
  ext: { fill: '#F3F4F6', stroke: '#6B7280', text: '#1F2937' },
  human: { fill: '#ECFDF3', stroke: '#16A34A', text: '#14532D' },
  agent: { fill: '#E6FAFB', stroke: '#0891B2', text: '#164E63' },
};

const style = `
  <style>
    .t { font-family: ${FONT}; }
    .flow { stroke-dasharray: 7 7; animation: dash 1.1s linear infinite; }
    .flow.slow { animation-duration: 2.2s; }
    @keyframes dash { to { stroke-dashoffset: -28; } }
    .pulse { animation: pulse 2.4s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
    @keyframes pulse { 0%, 100% { opacity: .35; transform: scale(1); } 50% { opacity: 1; transform: scale(1.25); } }
    @media (prefers-reduced-motion: reduce) { .flow, .pulse, .hl { animation: none !important; } }
  </style>`;

const markers = (colors) =>
  colors
    .map(
      ([id, color]) =>
        `<marker id="${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${color}"/></marker>`,
    )
    .join('');

const shadow = `<filter id="sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#0F172A" flood-opacity=".10"/></filter>`;

function text(x, y, s, { size = 14, weight = 400, color = '#1F2937', anchor = 'start', opacity = 1 } = {}) {
  return `<text class="t" x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}" opacity="${opacity}">${esc(s)}</text>`;
}

function badge(x, y, n, color, r = 13) {
  return `<g><circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>${text(x, y + r * 0.38, n, { size: r + 1, weight: 700, color: '#fff', anchor: 'middle' })}</g>`;
}

function panel(x, y, w, h, pal, title, subtitle, icon) {
  return `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${pal.fill}" stroke="${pal.stroke}" stroke-width="2"/></g>
  ${text(x + 20, y + 34, `${icon}  ${title}`, { size: 19, weight: 700, color: pal.text })}
  ${subtitle ? text(x + 20, y + 56, subtitle, { size: 13, color: pal.text, opacity: 0.8 }) : ''}`;
}

function item(x, y, w, pal, label, sub) {
  const h = sub ? 52 : 40;
  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#FFFFFF" stroke="${pal.stroke}" stroke-opacity=".35"/>
    <rect x="${x}" y="${y}" width="6" height="${h}" rx="3" fill="${pal.stroke}"/>
    ${text(x + 18, y + (sub ? 22 : 25), label, { size: 14, weight: 600, color: '#111827' })}
    ${sub ? text(x + 18, y + 41, sub, { size: 12, color: '#4B5563' }) : ''}
  </g>`;
}

const arrow = (d, color, marker, { cls = 'flow', width = 2.5, both = false } = {}) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" class="${cls}" marker-end="url(#${marker})"${both ? ` marker-start="url(#${marker})"` : ''}/>`;

function label(x, y, s, color) {
  const w = s.length * 6.6 + 16;
  return `<g><rect x="${x - w / 2}" y="${y - 14}" width="${w}" height="20" rx="10" fill="#FFFFFF" stroke="${color}" stroke-opacity=".45"/>${text(x, y + 1, s, { size: 12, weight: 600, color, anchor: 'middle' })}</g>`;
}

function svg(W, H, title, desc, defs, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="title desc">
  <title id="title">${esc(title)}</title>
  <desc id="desc">${esc(desc)}</desc>
  ${style}<defs>${shadow}${defs}</defs>${body.join('\n')}
</svg>`;
}

// ---------------------------------------------------------------- 1. System architecture
function system() {
  const W = 1280;
  const H = 900;
  const p = [];
  p.push(`<rect width="${W}" height="${H}" rx="24" fill="#F8FAFC"/>`);
  p.push(text(40, 54, 'IncidentFlow — system architecture', { size: 28, weight: 800, color: '#0F172A' }));
  p.push(
    text(40, 82, 'The API answers 202 right away; a worker runs the durable LangGraph investigation and pauses for people.', {
      size: 15,
      color: '#475569',
    }),
  );

  // External services
  const ext = [
    { x: 300, w: 240, icon: '🔐', t: 'Cognito / Keycloak', s: 'access tokens' },
    { x: 800, w: 210, icon: '🧠', t: 'OpenAI', s: 'models · embeddings' },
    { x: 1030, w: 210, icon: '🔭', t: 'LangSmith', s: 'traces · evaluation' },
  ];
  for (const e of ext) {
    p.push(`<g filter="url(#sh)"><rect x="${e.x}" y="112" width="${e.w}" height="70" rx="14" fill="#FFFFFF" stroke="${C.ext.stroke}" stroke-width="1.5" stroke-dasharray="4 3"/></g>`);
    p.push(text(e.x + 16, 142, `${e.icon}  ${e.t}`, { size: 16, weight: 700, color: C.ext.text }));
    p.push(text(e.x + 16, 165, e.s, { size: 12, color: '#6B7280' }));
  }

  const top = 240;
  const ph = 300;
  const mid = top + ph / 2;

  p.push(panel(40, top, 220, ph, C.client, 'Dashboard', 'React 19 + Vite · nginx', '🖥️'));
  [
    ['Overview', 'metrics · recent incidents'],
    ['Incidents', 'create · priority · status'],
    ['Investigations', 'live multi-agent trace'],
    ['Approvals', 'reviews · Jira writes'],
  ].forEach(([l, s], i) => p.push(item(56, top + 76 + i * 56, 188, C.client, l, s)));

  p.push(panel(300, top, 240, ph, C.api, 'FastAPI', 'Pydantic v2 · /api', '⚡'));
  [
    ['Incidents & history', 'CRUD · past investigations'],
    ['InvestigationService', 'PENDING row → job → 202'],
    ['Human review', 'resolve → re-enqueue'],
    ['Health & metrics', 'readiness · correlation ids'],
  ].forEach(([l, s], i) => p.push(item(316, top + 76 + i * 56, 208, C.api, l, s)));

  p.push(panel(580, top, 180, ph, C.queue, 'Job queue', 'SQS · ElasticMQ locally', '📬'));
  p.push(`<rect x="596" y="${top + 86}" width="148" height="150" rx="10" fill="#FFFFFF" stroke="${C.queue.stroke}" stroke-opacity=".4"/>`);
  for (let j = 0; j < 4; j++) {
    const y = top + 100 + j * 34;
    p.push(`<rect x="612" y="${y}" width="116" height="22" rx="5" fill="${C.queue.stroke}" opacity=".15"/>`);
  }
  for (let j = 0; j < 3; j++) {
    p.push(
      `<rect x="0" y="0" width="116" height="22" rx="5" fill="${C.queue.stroke}" opacity="0"><animateMotion dur="3.6s" begin="${(j * 1.2).toFixed(1)}s" repeatCount="indefinite" path="M612,${top + 100} L612,${top + 202}"/><animate attributeName="opacity" values="0;.85;.85;0" dur="3.6s" begin="${(j * 1.2).toFixed(1)}s" repeatCount="indefinite"/></rect>`,
    );
  }
  p.push(text(596, top + 262, '{ investigation_id }', { size: 13, weight: 600, color: C.queue.text }));
  p.push(text(596, top + 282, 'sweeper re-sends lost jobs', { size: 12, color: C.queue.text, opacity: 0.8 }));

  p.push(panel(800, top, 440, ph, C.worker, 'Investigation worker', 'lease-fenced · heartbeat · job timeout', '⚙️'));
  // LangGraph pipeline
  p.push(text(820, top + 92, 'LangGraph workflow', { size: 14, weight: 700, color: '#111827' }));
  const nodes = ['validate', 'prepare', 'investigate', 'capture', 'review', 'finalize'];
  const nw = 62;
  nodes.forEach((n, i) => {
    const x = 820 + i * 69;
    const pal = n === 'review' ? C.human : n === 'investigate' ? C.agent : C.worker;
    p.push(`<rect x="${x}" y="${top + 104}" width="${nw}" height="30" rx="8" fill="#FFFFFF" stroke="${pal.stroke}" stroke-width="1.5"/>`);
    p.push(text(x + nw / 2, top + 124, n, { size: 10.5, weight: 700, color: pal.text, anchor: 'middle' }));
    if (i < nodes.length - 1)
      p.push(`<path d="M${x + nw},${top + 119} L${x + 69},${top + 119}" stroke="#94A3B8" stroke-width="1.5"/>`);
  });
  p.push(
    `<circle r="6" fill="${C.worker.stroke}"><animateMotion dur="6s" repeatCount="indefinite" path="M851,${top + 146} L1196,${top + 146}"/></circle>`,
  );
  p.push(`<path d="M851,${top + 146} L1196,${top + 146}" stroke="${C.worker.stroke}" stroke-opacity=".25" stroke-width="2"/>`);
  p.push(item(816, top + 168, 408, C.agent, 'Supervisor agent (LangChain create_agent)', 'tool selector ≤ 5 · retry · 2 calls per specialist · typed report'));
  p.push(item(816, top + 230, 408, C.human, 'Human-in-the-loop', 'report review interrupt · approval before any Jira write'));
  p.push(`<circle cx="1204" cy="${top + 194}" r="7" fill="${C.agent.stroke}" class="pulse"/>`);

  // Bottom row: PostgreSQL + specialists
  const by = 610;
  p.push(panel(40, by, 500, 170, C.db, 'PostgreSQL 16', 'SQLAlchemy 2 · Alembic', '🗄️'));
  const chips = ['incidents', 'investigations + leases', 'LangGraph checkpoints', 'confirmed lessons'];
  chips.forEach((c, i) => {
    const x = 60 + (i % 2) * 236;
    const y = by + 76 + Math.floor(i / 2) * 44;
    p.push(`<rect x="${x}" y="${y}" width="224" height="32" rx="16" fill="#FFFFFF" stroke="${C.db.stroke}" stroke-opacity=".5"/>`);
    p.push(text(x + 112, y + 21, c, { size: 13, weight: 600, color: C.db.text, anchor: 'middle' }));
  });

  p.push(panel(580, by, 660, 170, C.agent, 'Specialist agents', 'least-privilege MCP tools · evidence wrapped as untrusted', '🕵️'));
  const specs = [
    ['IT Ops', 'Jira MCP'],
    ['Data', 'MongoDB MCP'],
    ['Knowledge', 'Pinecone'],
    ['GitHub', 'GitHub MCP'],
    ['CloudWatch', 'CloudWatch MCP'],
  ];
  specs.forEach(([n, s], i) => {
    const x = 596 + i * 128;
    p.push(`<rect x="${x}" y="${by + 76}" width="118" height="74" rx="12" fill="#FFFFFF" stroke="${C.agent.stroke}" stroke-opacity=".45"/>`);
    p.push(text(x + 59, by + 106, n, { size: 14, weight: 700, color: '#111827', anchor: 'middle' }));
    p.push(text(x + 59, by + 128, s, { size: 12, color: '#4B5563', anchor: 'middle' }));
    p.push(`<circle cx="${x + 59}" cy="${by + 76}" r="5" fill="${C.agent.stroke}" class="pulse" style="animation-delay:${(i * 0.45).toFixed(2)}s"/>`);
  });

  // Arrows
  p.push(arrow(`M260,${mid - 20} L296,${mid - 20}`, C.client.stroke, 'mBlue'));
  p.push(arrow(`M300,${mid + 20} L264,${mid + 20}`, C.api.stroke, 'mViolet', { cls: 'flow slow' }));
  p.push(arrow(`M540,${mid} L576,${mid}`, C.api.stroke, 'mViolet'));
  p.push(arrow(`M760,${mid} L796,${mid}`, C.queue.stroke, 'mRose'));
  p.push(arrow(`M1020,${top + ph} L1020,${by - 4}`, C.agent.stroke, 'mCyan'));
  p.push(arrow(`M420,${top + ph} L420,${by - 4}`, C.db.stroke, 'mGreen', { both: true }));
  p.push(arrow(`M840,${top + ph} C840,575 560,560 544,${by + 40}`, C.db.stroke, 'mGreen', { both: true }));
  p.push(arrow(`M420,${top} L420,186`, C.ext.stroke, 'mGray', { cls: 'flow slow' }));
  p.push(arrow(`M905,${top} L905,186`, C.worker.stroke, 'mAmber', { both: true }));
  p.push(arrow(`M1135,${top} L1135,186`, C.ext.stroke, 'mGray', { cls: 'flow slow' }));

  p.push(badge(278, mid - 44, '1', C.client.stroke));
  p.push(badge(558, mid - 24, '2', C.api.stroke));
  p.push(badge(778, mid - 24, '3', C.queue.stroke));
  p.push(badge(1046, 575, '4', C.agent.stroke));
  p.push(label(1120, 579, 'delegate', C.agent.stroke));
  p.push(badge(700, 568, '5', C.db.stroke));
  p.push(label(420, 212, 'JWT', C.ext.stroke));
  p.push(label(905, 212, 'LLM calls', C.worker.stroke));

  // How it flows
  const flows = [
    ['declare an incident, follow it live', C.client.stroke],
    ['PENDING row + job, 202', C.api.stroke],
    ['the worker claims it with a lease', C.queue.stroke],
    ['the supervisor delegates to specialists', C.agent.stroke],
    ['checkpoints survive restarts', C.db.stroke],
  ];
  p.push(text(40, 822, 'How it flows', { size: 15, weight: 700, color: '#0F172A' }));
  let fx = 40;
  flows.forEach(([t, c], i) => {
    p.push(badge(fx + 10, 852, String(i + 1), c, 10));
    p.push(text(fx + 28, 857, t, { size: 13, color: '#334155' }));
    fx += t.length * 6.2 + 46;
  });

  return svg(
    W,
    H,
    'IncidentFlow system architecture',
    'The React dashboard calls FastAPI, which saves a PENDING investigation and sends a job to an SQS queue (ElasticMQ locally). A worker claims it with a lease and runs the LangGraph workflow: validate, prepare, investigate, capture the report, an optional human review, finalize. The supervisor agent delegates to five specialist agents through least-privilege MCP tools (Jira, MongoDB, Pinecone, GitHub, CloudWatch). PostgreSQL keeps incidents, investigations, LangGraph checkpoints and confirmed lessons. OpenAI provides the models, LangSmith the traces, Cognito or Keycloak the access tokens.',
    markers([
      ['mBlue', C.client.stroke],
      ['mViolet', C.api.stroke],
      ['mRose', C.queue.stroke],
      ['mAmber', C.worker.stroke],
      ['mGreen', C.db.stroke],
      ['mGray', C.ext.stroke],
      ['mCyan', C.agent.stroke],
    ]),
    p,
  );
}

// ---------------------------------------------------------------- 2. An investigation's journey
function journey() {
  const W = 1280;
  const H = 720;
  const CW = 262;
  const CH = 168;
  const xs = [40, 350, 660, 970];
  const rows = [190, 470];
  const steps = [
    { pal: C.client, actor: 'Operator', icon: '🚨', t: 'Declares an incident', d: ['POST /api/investigations', '→ PENDING row, 202'] },
    { pal: C.queue, actor: 'Queue', icon: '📬', t: 'Job enqueued', d: ['{ investigation_id } to SQS', '(ElasticMQ locally)'] },
    { pal: C.worker, actor: 'Worker', icon: '🔒', t: 'Claims with a lease', d: ['RUNNING + heartbeat; every', 'write fenced by the lease'] },
    { pal: C.worker, actor: 'Workflow', icon: '✅', t: 'Validate & prepare', d: ['Empty or > 5,000 chars rejected', 'before any model call'] },
    { pal: C.agent, actor: 'Supervisor', icon: '🕵️', t: 'Investigates', d: ['Up to 5 specialists: Jira,', 'MongoDB, Pinecone, GitHub, AWS'] },
    { pal: C.queue, actor: 'Safeguard', icon: '⏸️', t: 'Pause for review', d: ['Report review or Jira write', '→ AWAITING_HUMAN_REVIEW'] },
    { pal: C.human, actor: 'Operator', icon: '👍', t: 'Approves or rejects', d: ['resolve → job re-enqueued,', 'Command(resume=…) same thread'] },
    { pal: C.db, actor: 'Result', icon: '📋', t: 'Report & lessons', d: ['COMPLETED: evidence, confidence;', 'confirmed lessons → Pinecone'] },
  ];
  const pos = steps.map((_, i) => (i < 4 ? { x: xs[i], y: rows[0] } : { x: xs[7 - i], y: rows[1] }));
  const centers = pos.map((q) => ({ x: q.x + CW / 2, y: q.y + CH / 2 }));

  const p = [];
  p.push(`<rect width="${W}" height="${H}" rx="24" fill="#F8FAFC"/>`);
  p.push(text(40, 54, "An investigation's journey", { size: 28, weight: 800, color: '#0F172A' }));
  p.push(
    text(40, 82, 'From the incident to the report. Writes and report reviews always wait for an operator.', {
      size: 15,
      color: '#475569',
    }),
  );
  const legend = [
    ['Operator', C.client],
    ['Queue / safeguard', C.queue],
    ['Worker', C.worker],
    ['Agents', C.agent],
    ['Human', C.human],
    ['Result', C.db],
  ];
  let lx = 40;
  for (const [n, pal] of legend) {
    p.push(`<circle cx="${lx + 7}" cy="122" r="7" fill="${pal.stroke}"/>`);
    p.push(text(lx + 20, 127, n, { size: 13, weight: 600, color: '#334155' }));
    lx += n.length * 8 + 46;
  }

  for (let i = 0; i < 7; i++) {
    const a = pos[i];
    const b = pos[i + 1];
    const d =
      i === 3
        ? `M${a.x + CW / 2},${a.y + CH} L${b.x + CW / 2},${b.y - 6}`
        : i < 3
          ? `M${a.x + CW},${a.y + CH / 2} L${b.x - 6},${b.y + CH / 2}`
          : `M${a.x},${a.y + CH / 2} L${b.x + CW + 6},${b.y + CH / 2}`;
    p.push(arrow(d, '#94A3B8', 'mSlate'));
  }
  p.push(label(pos[3].x + CW / 2 + 74, (pos[3].y + CH + pos[4].y) / 2 + 5, 'graph continues', C.agent.stroke));

  const N = steps.length;
  const SLOT = 2;
  const TOTAL = N * SLOT;
  const on = (100 / N).toFixed(2);
  p.push(`<style>
    .hl { opacity: 0; animation: hl ${TOTAL}s linear infinite; }
    @keyframes hl { 0% { opacity: 0; } 2% { opacity: 1; } ${on}% { opacity: 1; } ${(Number(on) + 3).toFixed(2)}% { opacity: 0; } 100% { opacity: 0; } }
  </style>`);
  steps.forEach((s, i) => {
    const { x, y } = pos[i];
    p.push(`<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${CW}" height="${CH}" rx="18" fill="${s.pal.fill}" stroke="${s.pal.stroke}" stroke-width="2"/></g>`);
    p.push(`<rect class="hl" style="animation-delay:${i * SLOT}s" x="${x - 5}" y="${y - 5}" width="${CW + 10}" height="${CH + 10}" rx="22" fill="none" stroke="${s.pal.stroke}" stroke-width="4"/>`);
    p.push(badge(x + 26, y + 30, String(i + 1), s.pal.stroke));
    const pillW = s.actor.length * 7.2 + 20;
    p.push(`<rect x="${x + CW - pillW - 14}" y="${y + 18}" width="${pillW}" height="24" rx="12" fill="#FFFFFF" stroke="${s.pal.stroke}" stroke-opacity=".5"/>`);
    p.push(text(x + CW - pillW / 2 - 14, y + 35, s.actor, { size: 12, weight: 700, color: s.pal.text, anchor: 'middle' }));
    p.push(text(x + 20, y + 82, `${s.icon}  ${s.t}`, { size: 19, weight: 700, color: '#0F172A' }));
    s.d.forEach((line, k) => p.push(text(x + 20, y + 112 + k * 22, line, { size: 14, color: '#374151' })));
  });

  // Packet that stops on each card.
  const lens = [];
  for (let i = 0; i < N - 1; i++) lens.push(Math.hypot(centers[i + 1].x - centers[i].x, centers[i + 1].y - centers[i].y));
  const total = lens.reduce((a, b) => a + b, 0);
  const keyPoints = [0];
  const keyTimes = [0];
  let acc = 0;
  for (let i = 0; i < N - 1; i++) {
    keyPoints.push(acc / total);
    keyTimes.push((i * SLOT + SLOT * 0.6) / TOTAL);
    acc += lens[i];
    keyPoints.push(acc / total);
    keyTimes.push(((i + 1) * SLOT) / TOTAL);
  }
  keyPoints.push(1);
  keyTimes.push(1);
  const motion = `M${centers.map((c) => `${c.x},${c.y}`).join(' L')}`;
  const anim = `<animateMotion dur="${TOTAL}s" repeatCount="indefinite" path="${motion}" keyPoints="${keyPoints.map((v) => v.toFixed(4)).join(';')}" keyTimes="${keyTimes.map((v) => v.toFixed(4)).join(';')}" calcMode="linear"/>`;
  p.push(`<g><circle r="16" fill="#0F172A" opacity=".12">${anim}</circle><circle r="9" fill="#0F172A">${anim}</circle></g>`);

  p.push(text(40, H - 28, 'Every step is checkpointed in PostgreSQL (AsyncPostgresSaver): a paused investigation survives an API restart. Traced in LangSmith.', { size: 13, color: '#64748B' }));

  return svg(
    W,
    H,
    "An investigation's journey in IncidentFlow",
    '1 an operator declares an incident, 2 a job is sent to the queue, 3 a worker claims it with a lease, 4 the workflow validates and prepares the request, 5 the supervisor investigates with specialist agents, 6 a report review or a Jira write pauses the workflow, 7 the operator approves or rejects and the workflow resumes, 8 the report is saved and confirmed lessons are indexed.',
    markers([['mSlate', '#94A3B8']]),
    p,
  );
}

writeFileSync(path.join(out, 'system.svg'), system());
writeFileSync(path.join(out, 'investigation-journey.svg'), journey());
console.log('written', out);
