/* Demo mode: a stand-in for the Express API that runs in the browser, for the GitHub Pages preview.
   Same endpoints, responses and rules as server/. Data is saved in this browser's localStorage, shared by its tabs.
   Each tab has its own sign-in (sessionStorage), so two tabs can be two students in the enrollment line. */
import * as seed from "../../server/seed-data.js";
import { conflicts, overlaps } from "../lib/schedule.js";

export const DEMO_PASSWORD = "queusc2026";
const KEY = "queusc.demo.v1";
const SESSION = "queusc.demo.session";
const TTL = 8 * 60 * 60 * 1000;
const TERM = { key: "2026-2027-1", term: "1st", label: "1st Semester, A.Y. 2026-2027" };
const MAX_UNITS = 30;
const YEARS = ["", "1st", "2nd", "3rd", "4th", "5th"];
const WAIT_TIMEOUT = 45000;
const TURN_IDLE = 90000;
const DAY_CODES = ["M", "T", "W", "Th", "F", "S"];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const idOf = (code) => code.toLowerCase().replace(/[^a-z0-9]/g, "");
const termName = (y, t) => (t === "Summer" ? `${YEARS[y]} Year, Summer` : `${YEARS[y]} Year, ${t} Semester`);
const iso = (ms) => new Date(ms).toISOString();
const text = (v, max) => String(v ?? "").trim().slice(0, max);
const int = (v) => (Number.isInteger(Number(v)) && String(v).trim() !== "" ? Number(v) : NaN);

class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => { throw new ApiError(status, message); };

/* Storage */
function seedState() {
  const p = seed.program;
  const s = {
    users: [], programs: [{ code: p.code, name: p.name, degree: p.degree, effectiveYear: p.effectiveYear }],
    courses: {}, prospectus: [], prereqs: {}, grades: {}, rooms: [], sections: [], blocks: [], windows: {},
    payments: [], advising: {}, enrollments: {}, queue: [],
    settings: { queueCapacity: 50, turnMinutes: 15, downpaymentAmount: seed.DOWNPAYMENT }, nextId: 1
  };
  let order = 0;
  let extra = 0;
  for (const t of seed.terms) {
    for (const [code, title, units, req] of t.courses) {
      s.courses[code] = { title, units, color: seed.COLORS[code] || seed.PALETTE[extra++ % seed.PALETTE.length] };
      s.prospectus.push({ program: p.code, code, year: t.year, term: t.term, order: order++, standing: typeof req === "string" ? parseInt(req, 10) : null });
      if (Array.isArray(req)) s.prereqs[code] = [...req];
    }
  }
  const user = (u, role, extraCols = {}) => ({ id: u.id, email: u.email, first: u.first, middle: u.middle, last: u.last, color: u.color, role, program: null, year: null, ...extraCols });
  for (const u of seed.faculty) s.users.push(user(u, "faculty"));
  for (const u of seed.registrar) s.users.push(user(u, "registrar"));
  for (const u of seed.students) s.users.push(user(u, "student", { program: p.code, year: seed.YEAR_LEVEL }));
  const GRADES = [1.2, 1.5, 1.7, 1.9, 2.1, 1.4, 2.4, 1.6];
  seed.students.forEach((u, si) => {
    s.grades[u.id] = {};
    seed.terms.slice(0, seed.PASSED_TERMS).forEach((t, ti) => {
      t.courses.forEach(([code], ci) => { s.grades[u.id][code] = GRADES[(si * 3 + ci + ti) % GRADES.length]; });
    });
  });
  const rooms = new Set();
  const byKey = {};
  for (const t of seed.terms) {
    for (const [code, , units] of t.courses) {
      for (const [g, days, start, end, room, fac, enrolled, cap] of seed.handGroups[idOf(code)] || seed.generateGroups(code, units)) {
        if (!rooms.has(room)) {
          rooms.add(room);
          s.rooms.push({ code: room, building: room.startsWith("Gym") ? "Gymnasium" : "Talamban Campus, Learning Resource Center", capacity: Math.max(cap, 40) });
        }
        const teacher = seed.faculty.find((f) => fac.includes(f.sectionName));
        const sec = { id: s.nextId++, code, group: g, days, start, end, room, faculty: fac, facultyId: teacher?.id ?? null, capacity: cap, enrolled };
        s.sections.push(sec);
        byKey[`${code}#${g}`] = sec.id;
      }
    }
  }
  for (const [label, b] of Object.entries(seed.blocks)) {
    s.blocks.push({ id: s.nextId++, label, program: p.code, year: seed.YEAR_LEVEL, capacity: b.cap, enrolled: b.enrolled,
      sectionIds: Object.entries(b.picks).map(([code, g]) => byKey[`${code}#${g}`]) });
  }
  const opens = new Date();
  opens.setHours(8, 0, 0, 0);
  if (opens > Date.now()) opens.setDate(opens.getDate() - 1);
  const closes = new Date(opens.getTime() + 30 * 86400000);
  closes.setHours(18, 0, 0, 0);
  for (const y of [1, 2, 3, 4]) s.windows[y] = { opensAt: iso(opens), closesAt: iso(closes) };
  s.payments.push({ userId: "22103502", amount: seed.DOWNPAYMENT, reference: "DP-2026-118273", channel: "Over the counter, Business Office", paidAt: iso(Date.now()) });
  return s;
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.users) return s;
  } catch {
    // Unreadable: start over.
  }
  const s = seedState();
  save(s);
  return s;
}
function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked: changes last until reload */ }
}
export function resetDemo() {
  try {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(SESSION);
  } catch { /* ignore */ }
}

function sessionUser(s) {
  try {
    const sess = JSON.parse(sessionStorage.getItem(SESSION));
    if (sess && sess.expires > Date.now()) return s.users.find((u) => u.id === sess.id) || null;
  } catch { /* ignore */ }
  return null;
}

const programName = (s, code) => s.programs.find((p) => p.code === code)?.name ?? null;
const publicUser = (s, u) => ({
  id: u.id, email: u.email, first: u.first, middle: u.middle, last: u.last, color: u.color, role: u.role,
  program: programName(s, u.program), programCode: u.program, yearLevel: u.year
});
const fullRow = (u) => `${u.last}, ${u.first} ${u.middle}`.trim();

/* Student data, ported from server/student.js */
const tuple = (x) => [x.group, x.days, x.start, x.end, x.room, x.faculty, x.enrolled, x.capacity];
const sectionView = (s, x) => {
  const c = s.courses[x.code];
  return { id: idOf(x.code), code: x.code, title: c.title, units: c.units, color: c.color, group: x.group, days: x.days.split(" "),
    start: x.start, end: x.end, room: x.room, faculty: x.faculty, enrolled: x.enrolled, cap: x.capacity };
};
const TERM_ORDER = { "1st": 0, "2nd": 1, Summer: 2 };

function catalogFor(s, u) {
  const rows = s.prospectus.filter((r) => r.program === u.program)
    .sort((a, b) => a.year - b.year || TERM_ORDER[a.term] - TERM_ORDER[b.term] || a.order - b.order);
  const grades = s.grades[u.id] || {};
  const passed = new Set(Object.entries(grades).filter(([, g]) => g <= 3).map(([c]) => c));
  const terms = [];
  const catalog = rows.map((r) => {
    let ti = terms.findIndex((t) => t.year === r.year && t.term === r.term);
    if (ti < 0) ti = terms.push({ year: r.year, term: r.term, name: termName(r.year, r.term) }) - 1;
    const reqs = s.prereqs[r.code] || [];
    const secs = s.sections.filter((x) => x.code === r.code).sort((a, b) => a.group - b.group);
    let status;
    let reason = "";
    if (passed.has(r.code)) status = "passed";
    else if (r.year === u.year && r.term === TERM.term) status = "current";
    else if (r.standing && r.standing > u.year) {
      status = "locked";
      reason = `Needs ${YEARS[r.standing]} year standing`;
    } else {
      const missing = reqs.filter((c) => !passed.has(c));
      status = missing.length ? "locked" : "available";
      if (missing.length) reason = `Needs ${missing.join(" and ")}`;
    }
    if (status === "available" && !secs.length) {
      status = "locked";
      reason = "Not offered this term";
    }
    const c = s.courses[r.code];
    const course = { id: idOf(r.code), code: r.code, title: c.title, units: c.units, color: c.color,
      req: r.standing ? YEARS[r.standing] : reqs.length ? reqs : null, termIndex: ti, termName: terms[ti].name,
      status, reason, grade: grades[r.code] ?? null };
    if (status === "current" || status === "available") course.groups = secs.map(tuple);
    return course;
  });
  return { terms, catalog, currentTermIndex: terms.findIndex((t) => t.year === u.year && t.term === TERM.term) };
}

function blocksFor(s, u) {
  const out = {};
  for (const b of s.blocks.filter((x) => x.program === u.program && x.year === u.year).sort((a, c) => a.label.localeCompare(c.label))) {
    const picks = {};
    for (const id of b.sectionIds) {
      const x = s.sections.find((y) => y.id === id);
      if (x) picks[idOf(x.code)] = x.group;
    }
    out[b.label] = { id: b.id, picks, enrolled: b.enrolled, cap: b.capacity };
  }
  return out;
}

const paymentFor = (s, id) => {
  const p = s.payments.find((x) => x.userId === id);
  return p ? { amount: p.amount, reference: p.reference, channel: p.channel, paidAt: p.paidAt } : null;
};
const enrollmentFor = (s, id) => {
  const e = s.enrollments[id];
  if (!e) return null;
  const load = e.sectionIds.map((sid) => s.sections.find((x) => x.id === sid)).filter(Boolean)
    .sort((a, b) => a.code.localeCompare(b.code)).map((x) => sectionView(s, x));
  return { label: e.label, enrolledAt: e.createdAt, load };
};
const windowState = (w) => (!w ? "none" : Date.now() < Date.parse(w.opensAt) ? "upcoming" : Date.now() < Date.parse(w.closesAt) ? "open" : "closed");
const offerable = (catalog) => catalog.filter((c) => (c.status === "current" || c.status === "available") && c.groups?.length);

function enrollGate(s, u) {
  if (s.enrollments[u.id]) return "You're already enrolled this term.";
  const ws = windowState(s.windows[u.year]);
  if (ws === "upcoming") return "Your enrollment window hasn't opened yet.";
  if (ws !== "open") return "Your enrollment window has closed.";
  if (!paymentFor(s, u.id)) return "Pay your downpayment before enrolling.";
  if (!s.advising[u.id]?.courses.length) return "Choose your courses first.";
  return null;
}

function queueTick(s, userId) {
  const now = Date.now();
  s.queue = s.queue.filter((q) => (q.admittedAt ? q.expiresAt > now && now - q.lastSeen < TURN_IDLE : now - q.lastSeen < WAIT_TIMEOUT));
  const me = s.queue.find((q) => q.userId === userId);
  if (me) me.lastSeen = now;
  else s.queue.push({ userId, joinedAt: now, lastSeen: now, admittedAt: null, expiresAt: null });
  let free = s.settings.queueCapacity - s.queue.filter((q) => q.admittedAt).length;
  for (const q of s.queue.filter((x) => !x.admittedAt).sort((a, b) => a.joinedAt - b.joinedAt || a.userId.localeCompare(b.userId))) {
    if (free-- <= 0) break;
    q.admittedAt = now;
    q.expiresAt = now + s.settings.turnMinutes * 60000;
  }
  const mine = s.queue.find((q) => q.userId === userId);
  if (mine.admittedAt) return { status: "admitted", expiresAt: iso(mine.expiresAt) };
  const waiting = s.queue.filter((q) => !q.admittedAt);
  const ahead = waiting.filter((q) => q.joinedAt < mine.joinedAt || (q.joinedAt === mine.joinedAt && q.userId < userId)).length;
  return { status: "waiting", position: ahead + 1, waiting: waiting.length };
}

/* Routes */
function route(s, method, path, body) {
  if (method === "POST" && path === "/login") {
    const email = text(body?.email, 120).toLowerCase();
    const u = s.users.find((x) => x.email === email);
    if (!u || body?.password !== DEMO_PASSWORD) fail(401, "Wrong email or password.");
    sessionStorage.setItem(SESSION, JSON.stringify({ id: u.id, expires: Date.now() + TTL }));
    return { user: publicUser(s, u) };
  }
  if (method === "POST" && path === "/logout") {
    sessionStorage.removeItem(SESSION);
    return { ok: true };
  }
  const u = sessionUser(s);
  if (!u) fail(401, "Your session ended. Sign in again.");
  if (path === "/me") return { user: publicUser(s, u) };
  const role = (...roles) => { if (!roles.includes(u.role)) fail(403, "You don't have access to this page."); };

  if (path.startsWith("/faculty/")) return facultyRoute(s, u, role, method, path);
  if (path.startsWith("/registrar/")) {
    role("registrar");
    return registrarRoute(s, method, path.slice("/registrar".length), body || {});
  }
  role("student");
  return studentRoute(s, u, method, path, body || {});
}

function studentRoute(s, u, method, path, body) {
  if (method === "GET" && path === "/student") {
    const { terms, catalog, currentTermIndex } = catalogFor(s, u);
    const blocks = blocksFor(s, u);
    for (const b of Object.values(blocks)) delete b.id;
    const program = s.programs.find((p) => p.code === u.program);
    return {
      term: { key: TERM.key, label: TERM.label }, maxUnits: MAX_UNITS, program, terms, catalog, currentTermIndex, blocks,
      window: s.windows[u.year] || null,
      windows: Object.entries(s.windows).map(([y, w]) => ({ yearLevel: Number(y), ...w })).sort((a, b) => a.yearLevel - b.yearLevel),
      payment: paymentFor(s, u.id), advising: s.advising[u.id] || null, enrollment: enrollmentFor(s, u.id),
      downpaymentAmount: s.settings.downpaymentAmount, serverTime: iso(Date.now())
    };
  }
  if (method === "GET" && path === "/seats") {
    const sections = {};
    for (const x of s.sections) (sections[idOf(x.code)] ||= {})[x.group] = x.enrolled;
    return { sections, blocks: Object.fromEntries(Object.entries(blocksFor(s, u)).map(([k, b]) => [k, b.enrolled])) };
  }
  if (method === "POST" && path === "/advising") {
    const ids = Array.isArray(body.courses) ? [...new Set(body.courses.map(String))] : [];
    if (s.enrollments[u.id]) fail(409, "You're already enrolled this term.");
    if (windowState(s.windows[u.year]) === "closed") fail(403, "Your enrollment window has closed.");
    const allowed = new Map(offerable(catalogFor(s, u).catalog).map((c) => [c.id, c]));
    const picked = ids.map((id) => allowed.get(id));
    if (!ids.length) fail(400, "Select at least one course.");
    if (picked.some((c) => !c)) fail(400, "One of those courses isn't open to you. Refresh the page and try again.");
    const units = picked.reduce((sum, c) => sum + c.units, 0);
    if (units > MAX_UNITS) fail(400, `That's ${units} units. The limit is ${MAX_UNITS}.`);
    s.advising[u.id] = { submittedAt: iso(Date.now()), courses: picked.map((c) => c.code) };
    return { advising: s.advising[u.id] };
  }
  if (method === "POST" && path === "/queue") {
    const gate = enrollGate(s, u);
    if (gate) fail(403, gate);
    return queueTick(s, u.id);
  }
  if (method === "POST" && path === "/enroll") return enroll(s, u, body);
  fail(404, "Not found.");
}

function enroll(s, u, body) {
  const gate = enrollGate(s, u);
  if (gate) fail(403, gate);
  const turn = s.queue.find((q) => q.userId === u.id && q.admittedAt && q.expiresAt > Date.now());
  if (!turn) fail(409, "Your turn in the enrollment line ended. Rejoin the line to continue.");
  const advised = new Set(s.advising[u.id].courses);
  const { catalog } = catalogFor(s, u);
  let chosen;
  let label;
  let block = null;
  if (body.mode === "block") {
    block = blocksFor(s, u)[body.block];
    if (!block) fail(400, "Choose Block A or Block B.");
    const current = catalog.filter((c) => c.status === "current").map((c) => c.code);
    if (current.length !== advised.size || !current.every((c) => advised.has(c))) {
      fail(400, "Blocks run exactly this term's curriculum. Advise those courses, and only those, to join one.");
    }
    chosen = s.sections.filter((x) => block.picks[idOf(x.code)] === x.group);
    label = `Block ${body.block}`;
  } else if (body.mode === "custom") {
    const groups = body.groups || {};
    const byId = Object.fromEntries([...advised].map((code) => [idOf(code), code]));
    if (Object.keys(groups).length !== advised.size || !Object.keys(groups).every((id) => byId[id])) {
      fail(400, "Choose one group for each course you advised.");
    }
    chosen = Object.entries(groups).map(([id, g]) => s.sections.find((x) => x.code === byId[id] && x.group === Number(g)) || fail(400, `${byId[id]} has no Group ${g}.`));
    const clash = conflicts(chosen.map((x) => sectionView(s, x)))[0];
    if (clash) fail(400, `${clash[0].code} and ${clash[1].code} overlap. Pick different groups.`);
    label = "Non-block";
  } else {
    fail(400, "Choose Block or Non-block.");
  }
  const units = chosen.reduce((sum, x) => sum + s.courses[x.code].units, 0);
  if (units > MAX_UNITS) fail(400, `That's ${units} units. The limit is ${MAX_UNITS}.`);
  if (block) {
    const b = s.blocks.find((x) => x.id === block.id);
    if (b.enrolled >= b.capacity) fail(409, `${label} just filled up. Choose the other block or go non-block.`);
    b.enrolled++;
  } else {
    const full = chosen.find((x) => x.enrolled >= x.capacity);
    if (full) fail(409, `${full.code} Group ${full.group} just filled up. Pick another group.`);
    for (const x of chosen) x.enrolled++;
  }
  s.enrollments[u.id] = { label, blockId: block?.id ?? null, sectionIds: chosen.map((x) => x.id), createdAt: iso(Date.now()) };
  s.queue = s.queue.filter((q) => q.userId !== u.id);
  return { enrollment: enrollmentFor(s, u.id) };
}

function facultyRoute(s, u, role, method, path) {
  role("faculty", "registrar");
  if (method !== "GET" || path !== "/faculty/classes") fail(404, "Not found.");
  const enrolledIn = (sid) => Object.entries(s.enrollments).filter(([, e]) => e.sectionIds.includes(sid))
    .map(([uid, e]) => ({ user: s.users.find((x) => x.id === uid), label: e.label })).filter((x) => x.user)
    .sort((a, b) => fullRow(a.user).localeCompare(fullRow(b.user)));
  return {
    term: TERM.label,
    classes: s.sections.filter((x) => x.facultyId === u.id).sort((a, b) => a.code.localeCompare(b.code) || a.group - b.group).map((x) => {
      const c = s.courses[x.code];
      return {
        id: x.id, code: x.code, title: c.title, units: c.units, color: c.color, group: x.group, days: x.days, start: x.start, end: x.end,
        room: x.room, enrolled: x.enrolled, capacity: x.capacity,
        students: enrolledIn(x.id).map(({ user, label }) => ({ id: user.id, name: fullRow(user), email: user.email, program: programName(s, user.program), yearLevel: user.year, label }))
      };
    })
  };
}

/* Registrar, ported from server/staff.js */
function registrarRoute(s, method, path, body) {
  const [, kind, rawKey] = path.split("/");
  const key = rawKey ? decodeURIComponent(rawKey) : null;
  if (method === "GET" && kind === "overview") return overview(s);
  if (kind === "courses") {
    if (method === "POST") {
      const code = text(body.code, 20).toUpperCase();
      if (!/^[A-Z0-9][A-Z0-9 .-]*$/.test(code)) fail(400, "Enter a course code such as CIS 2101.");
      if (s.courses[code]) fail(409, `${code} already exists.`);
      saveCourse(s, code, body, true);
      return { ok: true };
    }
    if (!s.courses[key]) fail(404, "That course no longer exists.");
    if (method === "PUT") { saveCourse(s, key, body, false); return { ok: true }; }
    if (method === "DELETE") {
      const ids = s.sections.filter((x) => x.code === key).map((x) => x.id);
      if (Object.values(s.enrollments).some((e) => e.sectionIds.some((id) => ids.includes(id)))) fail(409, "Students are enrolled in this course. Remove their enrollments first.");
      if (Object.values(s.grades).some((g) => key in g)) fail(409, "Students have grades in this course, so it can't be deleted.");
      if (s.blocks.some((b) => b.sectionIds.some((id) => ids.includes(id)))) fail(409, "This course is part of a block. Remove it from the block first.");
      delete s.courses[key];
      s.prospectus = s.prospectus.filter((r) => r.code !== key);
      s.sections = s.sections.filter((x) => x.code !== key);
      delete s.prereqs[key];
      for (const c of Object.keys(s.prereqs)) s.prereqs[c] = s.prereqs[c].filter((r) => r !== key);
      return { ok: true };
    }
  }
  if (kind === "sections") {
    if (method === "POST") {
      const code = text(body.code, 20);
      if (!s.courses[code]) fail(400, "Choose a course.");
      const v = checkSection(s, body);
      const group = Math.max(0, ...s.sections.filter((x) => x.code === code).map((x) => x.group)) + 1;
      s.sections.push({ id: s.nextId++, code, group, days: v.days, start: v.start, end: v.end, room: v.room, faculty: v.facultyName, facultyId: v.facultyId, capacity: v.capacity, enrolled: 0 });
      return { ok: true };
    }
    const cur = s.sections.find((x) => x.id === Number(key)) || fail(404, "That group no longer exists.");
    const taken = Object.values(s.enrollments).some((e) => e.sectionIds.includes(cur.id));
    if (method === "PUT") {
      const v = checkSection(s, body, cur);
      if (v.capacity < cur.enrolled) fail(400, `${cur.enrolled} seats are already taken. Capacity can't go below that.`);
      if (taken && (v.days !== cur.days || v.start !== cur.start || v.end !== cur.end)) fail(409, "Students are enrolled in this group, so its schedule can't change. Add a new group instead.");
      Object.assign(cur, { days: v.days, start: v.start, end: v.end, room: v.room, faculty: v.facultyName, facultyId: v.facultyId, capacity: v.capacity });
      return { ok: true };
    }
    if (method === "DELETE") {
      if (taken) fail(409, "Students are enrolled in this group, so it can't be deleted.");
      if (s.blocks.some((b) => b.sectionIds.includes(cur.id))) fail(409, "This group is part of a block, so it can't be deleted.");
      s.sections = s.sections.filter((x) => x !== cur);
      return { ok: true };
    }
  }
  if (kind === "rooms") {
    const capacity = int(body.capacity);
    const checkCap = () => { if (!(capacity >= 1 && capacity <= 500)) fail(400, "Capacity must be from 1 to 500."); };
    if (method === "POST") {
      const code = text(body.code, 40);
      if (!code) fail(400, "Enter the room code, such as LB446 TC.");
      checkCap();
      if (s.rooms.some((r) => r.code === code)) fail(409, `${code} already exists.`);
      s.rooms.push({ code, building: text(body.building, 80), capacity });
      return { ok: true };
    }
    const room = s.rooms.find((r) => r.code === key) || fail(404, "That room no longer exists.");
    if (method === "PUT") {
      checkCap();
      const big = Math.max(0, ...s.sections.filter((x) => x.room === key).map((x) => x.capacity));
      if (big && capacity < big) fail(400, `A group in this room seats ${big}. Lower that group first.`);
      Object.assign(room, { building: text(body.building, 80), capacity });
      return { ok: true };
    }
    if (method === "DELETE") {
      if (s.sections.some((x) => x.room === key)) fail(409, "Groups meet in this room. Move them first.");
      s.rooms = s.rooms.filter((r) => r !== room);
      return { ok: true };
    }
  }
  if (kind === "windows" && method === "PUT") {
    const year = int(key);
    const opens = new Date(body.opensAt);
    const closes = new Date(body.closesAt);
    if (!(year >= 1 && year <= 5)) fail(400, "Unknown year level.");
    if (isNaN(opens) || isNaN(closes) || opens >= closes) fail(400, "The window must open before it closes.");
    s.windows[year] = { opensAt: opens.toISOString(), closesAt: closes.toISOString() };
    return { ok: true };
  }
  if (kind === "payments" && method === "POST") {
    const userId = text(body.userId, 16);
    const amount = Number(body.amount);
    const reference = text(body.reference, 40).toUpperCase();
    const channel = text(body.channel, 80);
    if (!s.users.some((x) => x.id === userId && x.role === "student")) fail(400, "Choose a student.");
    if (!(amount > 0 && amount < 1e7)) fail(400, "Enter the amount paid.");
    if (!reference) fail(400, "Enter the receipt or reference number.");
    if (!channel) fail(400, "Enter how it was paid.");
    if (paymentFor(s, userId)) fail(409, "This student's downpayment is already recorded.");
    if (s.payments.some((p) => p.reference === reference)) fail(409, `Reference ${reference} is already used.`);
    s.payments.push({ userId, amount, reference, channel, paidAt: iso(Date.now()) });
    return { ok: true };
  }
  if (kind === "settings" && method === "PUT") {
    const cap = int(body.queueCapacity);
    const turn = int(body.turnMinutes);
    const amount = Number(body.downpaymentAmount);
    if (!(cap >= 1 && cap <= 1000)) fail(400, "Students enrolling at once must be from 1 to 1000.");
    if (!(turn >= 1 && turn <= 120)) fail(400, "Turn length must be from 1 to 120 minutes.");
    if (!(amount > 0 && amount < 1e7)) fail(400, "Enter the downpayment amount.");
    s.settings = { queueCapacity: cap, turnMinutes: turn, downpaymentAmount: amount };
    return { ok: true };
  }
  fail(404, "Not found.");
}

function overview(s) {
  const now = Date.now();
  const live = s.queue.filter((q) => (q.admittedAt ? q.expiresAt > now && now - q.lastSeen < TURN_IDLE : now - q.lastSeen < WAIT_TIMEOUT));
  return {
    term: TERM,
    programs: s.programs,
    courses: [...s.prospectus].sort((a, b) => a.program.localeCompare(b.program) || a.year - b.year || TERM_ORDER[a.term] - TERM_ORDER[b.term] || a.order - b.order)
      .map((r) => ({ code: r.code, title: s.courses[r.code].title, units: s.courses[r.code].units, programCode: r.program, yearLevel: r.year,
        term: r.term, termName: termName(r.year, r.term), standing: r.standing, prereqs: s.prereqs[r.code] || [] })),
    rooms: [...s.rooms].sort((a, b) => a.code.localeCompare(b.code)).map((r) => ({ ...r, used: s.sections.filter((x) => x.room === r.code).length })),
    sections: [...s.sections].sort((a, b) => a.code.localeCompare(b.code) || a.group - b.group).map((x) => ({
      id: x.id, code: x.code, group: x.group, days: x.days, start: x.start, end: x.end, room: x.room, faculty: x.faculty,
      facultyId: x.facultyId, capacity: x.capacity, enrolled: x.enrolled,
      realEnrolled: Object.values(s.enrollments).filter((e) => e.sectionIds.includes(x.id)).length
    })),
    windows: Object.entries(s.windows).map(([y, w]) => ({ yearLevel: Number(y), ...w })).sort((a, b) => a.yearLevel - b.yearLevel),
    students: s.users.filter((x) => x.role === "student").sort((a, b) => a.last.localeCompare(b.last)).map((x) => ({
      id: x.id, name: fullRow(x), email: x.email, yearLevel: x.year, programCode: x.program,
      enrolled: s.enrollments[x.id]?.label ?? null, payment: paymentFor(s, x.id)
    })),
    faculty: s.users.filter((x) => x.role === "faculty").map((f) => ({ id: f.id, name: `${f.last}, ${f.first}` })),
    queue: { waiting: live.filter((q) => !q.admittedAt).length, active: live.filter((q) => q.admittedAt).length },
    settings: s.settings
  };
}

function saveCourse(s, code, body, isNew) {
  const title = text(body.title, 120);
  const units = int(body.units);
  const year = int(body.yearLevel);
  const term = ["1st", "2nd", "Summer"].includes(body.term) ? body.term : null;
  const standing = body.standing === "" || body.standing == null ? null : int(body.standing);
  const program = text(body.programCode, 12);
  if (!title) fail(400, "Enter the course title.");
  if (!(units >= 1 && units <= 9)) fail(400, "Units must be from 1 to 9.");
  if (!(year >= 1 && year <= 5) || !term) fail(400, "Choose the year level and term.");
  if (standing !== null && !(standing >= 2 && standing <= 5)) fail(400, "Year standing must be from 2 to 5.");
  const prereqs = [...new Set((Array.isArray(body.prereqs) ? body.prereqs : []).map((c) => text(c, 20).toUpperCase()).filter(Boolean))];
  if (prereqs.includes(code)) fail(400, "A course can't be its own prerequisite.");
  const missing = prereqs.filter((c) => !s.courses[c]);
  if (missing.length) fail(400, `No course with code ${missing.join(", ")}.`);
  if (isNew) {
    if (!s.programs.some((p) => p.code === program)) fail(400, "Choose a program.");
    s.courses[code] = { title, units, color: "#5C9DFF" };
    const order = Math.max(-1, ...s.prospectus.filter((r) => r.program === program).map((r) => r.order)) + 1;
    s.prospectus.push({ program, code, year, term, order, standing });
  } else {
    Object.assign(s.courses[code], { title, units });
    const row = s.prospectus.find((r) => r.code === code && r.program === program);
    if (row) Object.assign(row, { year, term, standing });
  }
  s.prereqs[code] = prereqs;
}

function checkSection(s, body, cur = null) {
  const days = String(body.days ?? "").trim().split(/\s+/).filter(Boolean);
  if (!days.length || days.some((d) => !DAY_CODES.includes(d)) || new Set(days).size !== days.length) fail(400, "Days must be like M W, T Th, F or S.");
  const start = text(body.start, 5);
  const end = text(body.end, 5);
  if (!TIME.test(start) || !TIME.test(end) || start >= end) fail(400, "Enter a start time before the end time.");
  const capacity = int(body.capacity);
  if (!(capacity >= 1 && capacity <= 500)) fail(400, "Capacity must be from 1 to 500.");
  const room = s.rooms.find((r) => r.code === text(body.room, 40)) || fail(400, "Choose a room.");
  if (capacity > room.capacity) fail(400, `${room.code} only seats ${room.capacity}.`);
  const same = cur && cur.room === room.code && cur.days === days.join(" ") && cur.start === start && cur.end === end;
  if (!same) {
    const clash = s.sections.find((o) => o.room === room.code && o !== cur && overlaps({ days, start, end }, { days: o.days.split(" "), start: o.start, end: o.end }));
    if (clash) fail(409, `${room.code} is already used by ${clash.code} Group ${clash.group} at that time.`);
  }
  const facultyId = body.facultyId ? text(body.facultyId, 16) : null;
  let facultyName = text(body.faculty, 120) || "TBA";
  if (facultyId) {
    const f = s.users.find((x) => x.id === facultyId && x.role === "faculty") || fail(400, "Choose a faculty member from the list.");
    facultyName = `${f.last}, ${f.first}`;
  }
  return { days: days.join(" "), start, end, capacity, room: room.code, facultyId, facultyName };
}

// Answers one API call the way the server would: { status, data }.
export function demoRequest(method, path, body) {
  const s = load();
  try {
    const data = route(s, method, path, body);
    if (method !== "GET") save(s);
    return { status: 200, data: JSON.parse(JSON.stringify(data)) };
  } catch (err) {
    if (err instanceof ApiError) return { status: err.status, data: { error: err.message } };
    console.error(err);
    return { status: 500, data: { error: "Something went wrong. Try again." } };
  }
}
