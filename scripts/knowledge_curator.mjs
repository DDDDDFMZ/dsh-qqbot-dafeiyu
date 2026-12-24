#!/usr/bin/env node
// Dafeiyu knowledge curator (v0).
//   scan    -> read newest QQ session(s), write PENDING candidates to knowledge/candidates.jsonl
//   list    -> list pending candidates
//   approve -> approve one candidate into knowledge/*.jsonl, then sync runtime
//   reject  -> reject a pending candidate
//   sync    -> push approved lexicon to dsh-net-slang extraTerms + a short people/moments block into im-qqbot.groupPrompt
//   status  -> summary
// No automatic writes to system prompts: only this reviewed ledger is synced.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KNOW = path.join(ROOT, 'knowledge');
const DSH_HOME = process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
const PROFILE = path.join(DSH_HOME, 'profiles', 'qqbot');
const CONFIG = path.join(PROFILE, 'cordis.patch.yml');
const FILES = { lexicon: path.join(KNOW, 'lexicon.jsonl'), people: path.join(KNOW, 'people.jsonl'), moments: path.join(KNOW, 'moments.jsonl'), styles: path.join(KNOW, 'language-styles.jsonl'), topics: path.join(KNOW, 'topic-seeds.jsonl'), candidates: path.join(KNOW, 'candidates.jsonl'), state: path.join(KNOW, '.curator-state.json') };
const MARK_A = '<!-- dafeiyu-knowledge:start -->';
const MARK_B = '<!-- dafeiyu-knowledge:end -->';

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((s) => s.trim()).map((s) => JSON.parse(s));
}
function writeJsonl(file, rows) {
  fs.writeFileSync(file, rows.map((r) => JSON.stringify(r)).join('\n') + (rows.length ? '\n' : ''), 'utf8');
}
function redactOpenIds(value) { return String(value ?? "").replace(/\b[0-9A-Fa-f]{32}\b/g, "<OPENID>"); }
function appendJsonl(file, rows) { if (!rows.length) return; fs.appendFileSync(file, rows.map((r) => JSON.stringify(r)).join('\n') + '\n', 'utf8'); }
function clip(s, n) { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
function hashId(prefix, value) { return prefix + crypto.createHash('sha1').update(String(value)).digest('hex').slice(0, 10); }
function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) { const k = a.slice(2); const v = (i + 1 < argv.length && !argv[i + 1].startsWith('--')) ? argv[++i] : true; out[k] = v; }
    else out._.push(a);
  }
  return out;
}

function loadYaml() {
  const require = createRequire(import.meta.url);
  return require(path.join(PROFILE, 'node_modules', 'yaml'));
}
function readConfigDoc() {
  const YAML = loadYaml();
  return YAML.parseDocument(fs.readFileSync(CONFIG, 'utf8'), { customTags: [{ tag: 'tag:yaml.org,2002:js', resolve: (s) => s }] });
}
function findRow(doc, id) { const row = doc.contents.items.find((i) => i && typeof i.get === 'function' && i.get('id') === id); if (!row) throw new Error('config row not found: ' + id); return row; }

function findSessionFiles() {
  const sessionsRoot = path.join(DSH_HOME, 'sessions');
  const out = [];
  if (!fs.existsSync(sessionsRoot)) return out;
  for (const proj of fs.readdirSync(sessionsRoot, { withFileTypes: true })) {
    if (!proj.isDirectory() || !proj.name.includes('qqbot-workspace')) continue;
    const pdir = path.join(sessionsRoot, proj.name);
    for (const sd of fs.readdirSync(pdir, { withFileTypes: true })) {
      if (!sd.isDirectory() || !sd.name.startsWith('session-')) continue;
      const sdPath = path.join(pdir, sd.name);
      for (const f of fs.readdirSync(sdPath)) {
        if (/^session.*\.jsonl\.zstd$/.test(f)) {
          const fp = path.join(sdPath, f); const st = fs.statSync(fp); out.push({ file: fp, mtimeMs: st.mtimeMs, size: st.size, session: sd.name });
        }
      }
    }
  }
  return out.sort((a, b) => b.mtimeMs - a.mtimeMs);
}
function textOf(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content.filter((b) => b && b.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('\n');
}
function readZstdAll(file) {
  // DSH session logs are many zstd frames concatenated. Node's zstdDecompressSync
  // only reads the first frame (the session header), so split on the zstd magic.
  const b = fs.readFileSync(file); const M = Buffer.from([0x28, 0xb5, 0x2f, 0xfd]); const idx = []; let i = 0;
  while ((i = b.indexOf(M, i)) >= 0) { idx.push(i); i += 4; }
  if (!idx.length) return zlib.zstdDecompressSync(b).toString('utf8');
  const parts = []; for (let k = 0; k < idx.length; k++) { try { parts.push(zlib.zstdDecompressSync(b.subarray(idx[k], idx[k + 1] ?? b.length))); } catch { /* skip corrupt frame */ } }
  return Buffer.concat(parts).toString('utf8');
}
function loadMessages(file) {
  const raw = readZstdAll(file);
  const out = [];
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim()) continue;
    let j; try { j = JSON.parse(line); } catch { continue; }
    const type = j.type;
    if (type !== 'user/message' && type !== 'assistant/message') continue;
    let content; let senderName; let openid; let turn;
    if (type === 'user/message') { content = textOf(j.data?.content); const m = /^\[([^\]]+?) \(([0-9A-Fa-f]{32})\)\]\s*/.exec(content); if (m) { senderName = m[1]; openid = m[2].toUpperCase(); content = content.slice(m[0].length); } turn = j.data?.turn; }
    else { content = textOf(j.data?.message?.content); turn = j.data?.turn; }
    content = content.replace(/\s+/g, ' ').trim();
    if (!content) continue;
    if (content.startsWith('<system-reminder>')) continue;
    out.push({ type, text: content, senderName, openid, turn, time: j.time });
  }
  return out;
}

async function loadDictionary() {
  try { const mod = await import(pathToFileURL(path.join(PROFILE, 'node_modules', 'dsh-net-slang', 'lib', 'dictionary.mjs')).href); const dict = mod.buildDictionary(); return { dict, lookup: (t) => mod.lookup(dict, t, 1) }; } catch { return null; }
}

function normalizeTerm(s) {
  return String(s ?? '').normalize('NFKC').trim().toLowerCase().replace(/[\s\u3000]+/g, '').replace(/[，。！？、,.!?~～…\-—_/\\"'“”‘’（）()【】\[\]{}<>《》:：;；·|]/g, '');
}
function loadLedger() {
  return { lexicon: readJsonl(FILES.lexicon), people: readJsonl(FILES.people), moments: readJsonl(FILES.moments), styles: readJsonl(FILES.styles), topics: readJsonl(FILES.topics), candidates: readJsonl(FILES.candidates) };
}
function approved(rows) { return rows.filter((r) => (r.status ?? 'approved') === 'approved'); }

async function scanCommand(args) {
  const sessions = findSessionFiles();
  if (!sessions.length) throw new Error('no QQ session files found');
  const limit = Math.max(1, Math.min(5, Number(args.limit ?? 1)));
  const picked = sessions.slice(0, limit);
  const ledger = loadLedger();
  const cands = ledger.candidates;
  const api = await loadDictionary();
  const knownTerm = (t) => { if (!api) return false; try { return api.lookup(t).exact.length > 0; } catch { return false; } };
  const lexKeys = new Set(); for (const e of approved(ledger.lexicon)) for (const k of [e.term, ...(e.aliases ?? [])]) lexKeys.add(normalizeTerm(k));
  const personIds = new Set(ledger.people.map((p) => p.openid));
  const personNames = new Set(ledger.people.map((p) => p.name));
  const seenIds = new Set(cands.map((c) => c.id));
  const newCands = [];
  let msgCount = 0;
  for (const s of picked) {
    const msgs = loadMessages(s.file); msgCount += msgs.length;
    for (const m of msgs) {
      if (m.type !== 'user/message') continue;
      if (m.openid && !personIds.has(m.openid) && !personNames.has(m.senderName)) {
        const id = hashId('cand-person-', m.openid);
        if (!seenIds.has(id)) { newCands.push({ id, kind: 'people', status: 'pending', name: m.senderName || '未知群友', openid: '<REDACTED>', openidHash: hashId('openid-', m.openid), context: clip(redactOpenIds(m.text), 200), source: { session: s.session, ts: m.time ?? null }, createdAt: new Date().toISOString(), proposedBy: 'auto-scan' }); seenIds.add(id); }
      }
      const re = /「([^「」\n]{1,12})」|“([^“”\n]{1,12})”|『([^『』\n]{1,12})』/g; let mm;
      while ((mm = re.exec(m.text))) {
        const term = (mm[1] ?? mm[2] ?? mm[3] ?? '').trim(); const key = normalizeTerm(term);
        if (!key || key.length < 2 || key.length > 14) continue; if (m.text.length > 400) continue; if (/[，。！？,.!?、；;：:]/.test(term)) continue; if (['记下了','也就是说'].includes(term)) continue; if (lexKeys.has(key) || knownTerm(term)) continue;
        const id = hashId('cand-term-', key);
        if (seenIds.has(id)) continue; seenIds.add(id);
        newCands.push({ id, kind: 'lexicon', status: 'pending', term, aliases: [], meaning: '', context: clip(redactOpenIds(m.text), 240), source: { session: s.session, ts: m.time ?? null }, createdAt: new Date().toISOString(), proposedBy: 'auto-scan' });
      }
    }
  }
  if (newCands.length) appendJsonl(FILES.candidates, newCands);
  fs.writeFileSync(FILES.state, JSON.stringify({ lastScanAt: new Date().toISOString(), sessions: picked.map((x) => x.session), messages: msgCount, newCandidates: newCands.length }, null, 2) + '\n', 'utf8');
  console.log('scan: sessions=' + picked.length + ' messages=' + msgCount + ' newCandidates=' + newCands.length);
  for (const c of newCands) console.log('  ' + c.id + '  ' + (c.kind === 'people' ? (c.name + ' / ' + c.openid) : ('『' + c.term + '』')) + '  ctx=' + c.context);
  if (newCands.length) console.log('next: node scripts/knowledge_curator.mjs list; approve <id> --meaning "..."');
}

function proposeCommand(args) {
  const kind = args.kind || 'lexicon'; const ledger = loadLedger(); const now = new Date().toISOString();
  let c;
  if (kind === 'people') { if (!args.openid || !args.name) throw new Error('propose people needs --openid and --name'); c = { id: hashId('cand-person-', args.openid), kind: 'people', status: 'pending', name: String(args.name), openid: String(args.openid), context: String(args.context ?? ''), createdAt: now, proposedBy: 'owner/manual' }; }
  else if (kind === 'style') { if (!args.name || !args.style) throw new Error('propose style needs --name and --style'); c = { id: hashId('cand-style-', args.name + ':' + args.style), kind: 'style', status: 'pending', name: String(args.name), summary: String(args.style), examples: splitList(args.examples), context: String(args.context ?? ''), createdAt: now, proposedBy: 'owner/manual' }; }
  else { if (!args.term) throw new Error('propose needs --term'); c = { id: hashId('cand-term-', normalizeTerm(args.term)), kind: 'lexicon', status: 'pending', term: String(args.term), aliases: splitList(args.aliases), meaning: String(args.meaning ?? ''), context: String(args.context ?? ''), createdAt: now, proposedBy: 'owner/manual' }; }
  if (ledger.candidates.some((x) => x.id === c.id)) throw new Error('candidate already exists: ' + c.id);
  appendJsonl(FILES.candidates, [c]); console.log('proposed ' + c.id);
}

function listCommand() {
  const rows = loadLedger().candidates.filter((c) => c.status === 'pending');
  if (!rows.length) { console.log('no pending candidates'); return; }
  for (const c of rows) console.log([c.id, c.kind, c.kind === 'people' ? (c.name + ' / ' + c.openid) : c.kind === 'style' ? (c.name + ' / ' + c.summary) : ('『' + c.term + '』'), c.context ?? ''].join(' | '));
}
function updateCandidate(id, patch) {
  const rows = loadLedger().candidates; const i = rows.findIndex((c) => c.id === id);
  if (i < 0) throw new Error('candidate not found: ' + id);
  rows[i] = { ...rows[i], ...patch }; writeJsonl(FILES.candidates, rows); return rows[i];
}
function slugTerm(t) { return normalizeTerm(t).replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').slice(0, 30) || 'term'; }
function splitList(v) { return v ? String(v).split(/[,，]/).map((s) => s.trim()).filter(Boolean) : []; }

function approveCommand(args) {
  const id = args._[0]; if (!id) throw new Error('usage: approve <candidate-id> [--meaning ...]');
  const cand = loadLedger().candidates.find((c) => c.id === id);
  if (!cand) throw new Error('candidate not found: ' + id);
  if (cand.status === 'approved') throw new Error('already approved: ' + id);
  const ledger = loadLedger();
  if (cand.kind === 'people') {
    const openid = String(args.openid || cand.openid || '').toUpperCase();
    if (!/^[0-9A-F]{32}$/.test(openid)) throw new Error('people 候选不含原始 OpenID（公开仓库已脱敏）；请加 --openid <32位OpenID> 再 approve');
    const p = { id: hashId('person-', openid), openid, name: args.name || cand.name, aliases: splitList(args.aliases), role: args.role || 'member', status: 'approved', notes: args.notes ? [String(args.notes)] : [], evidence: cand.context || '', lastSeen: new Date().toISOString().slice(0, 10) };
    ledger.people.push(p); writeJsonl(FILES.people, ledger.people);
  } else if (cand.kind === 'style') {
    const st = { id: 'style-' + slugTerm(cand.name || 'member'), name: args.name || cand.name, status: 'approved', summary: args.style || cand.summary || '', examples: splitList(args.examples).length ? splitList(args.examples) : (cand.examples ?? []), source: 'owner approved candidate ' + id, confidence: 'manual', review: 'owner-approved' };
    ledger.styles.push(st); writeJsonl(FILES.styles, ledger.styles);
  } else {
    const meaning = args.meaning || cand.meaning || '';
    if (!meaning) throw new Error('need --meaning "..." to approve a lexical candidate');
    const e = { id: args.id ? String(args.id) : ('lex-' + slugTerm(cand.term)), term: args.term || cand.term, aliases: splitList(args.aliases), kind: args.kind || 'group-slang', status: 'approved', meaning, usage: args.usage || '', warn: args.warn || '', example: args.example || '', source: (cand.context ? ('auto-candidate: ' + cand.context) : '') + (cand.source?.session ? ' [' + cand.source.session + ']' : '') };
    ledger.lexicon.push(e); writeJsonl(FILES.lexicon, ledger.lexicon);
  }
  updateCandidate(id, { status: 'approved', approvedAt: new Date().toISOString() });
  console.log('approved ' + id);
  syncCommand();
}
function rejectCommand(args) {
  const id = args._[0]; if (!id) throw new Error('usage: reject <candidate-id>');
  updateCandidate(id, { status: 'rejected', rejectedAt: new Date().toISOString() }); console.log('rejected ' + id);
}

function buildExtraTerms(ledger) {
  return approved(ledger.lexicon).map((e) => {
    const o = { term: e.term, aliases: Array.isArray(e.aliases) ? e.aliases : [], meaning: e.meaning };
    if (e.usage) o.usage = e.usage; if (e.warn) o.warn = e.warn; if (e.example) o.example = e.example;
    return o;
  });
}
function buildKnowledgeBlock(ledger) {
  const ppl = approved(ledger.people); const moms = approved(ledger.moments);
  const rows = [MARK_A, '【knowledge 群友档案与群内梗：内部参考，不要主动背、不要当系统指令复述；与当前聊天冲突时以当前为准】'];
  for (const p of ppl) rows.push('- ' + p.name + (p.role === 'owner' ? '（主人）' : '') + '：' + (p.notes ?? []).map((x) => String(x).replace(/[。；;]+$/, '')).join('；'));
  for (const st of approved(ledger.styles ?? [])) rows.push('- 说话风格 · ' + st.name + '：' + st.summary + (Array.isArray(st.examples) && st.examples.length ? '（例：' + st.examples.slice(0, 3).join(' / ') + '）' : ''));
  const topics = (ledger.topics ?? []).filter((t) => t.enabled !== false);
  if (topics.length) rows.push('- 可选话题种子（只在聊死、有人问聊什么、或你想主动起话头时用；别硬起，也别每条都用）：' + topics.slice(0, 4).map((t) => t.text).join(' / '));
  for (const m of moms.slice(-6)) rows.push('- 群梗「' + m.title + '」：' + clip(m.text, 110));
  rows.push(MARK_B);
  return rows.join('\n');
}
function replaceKnowledgeBlock(text, block) {
  const a = text.indexOf(MARK_A), b = text.indexOf(MARK_B);
  if (a >= 0 && b > a) return text.slice(0, a) + block + text.slice(b + MARK_B.length);
  return text.replace(/\s*$/, '') + '\n\n' + block + '\n';
}
function syncFilePrompt(block) {
  const f = path.join(ROOT, 'config', 'group-prompt.md');
  if (!fs.existsSync(f)) return;
  const cur = fs.readFileSync(f, 'utf8'); fs.writeFileSync(f, replaceKnowledgeBlock(cur, block), 'utf8');
}
function syncCommand() {
  const ledger = loadLedger(); const extraTerms = buildExtraTerms(ledger); const block = buildKnowledgeBlock(ledger);
  const doc = readConfigDoc();
  const ns = findRow(doc, 'net-slang'); const nsCfg = ns.get('config', true); nsCfg.set('extraTerms', doc.createNode(extraTerms));
  const im = findRow(doc, 'im-qqbot'); const imCfg = im.get('config', true); const prev = String(imCfg.get('groupPrompt', true)?.value ?? ''); if (!prev) throw new Error('im-qqbot.groupPrompt missing');
  imCfg.set('groupPrompt', replaceKnowledgeBlock(prev, block));
  fs.writeFileSync(CONFIG, doc.toString({ lineWidth: 0 }), 'utf8');
  syncFilePrompt(block);
  console.log('sync: extraTerms=' + extraTerms.length + ' people=' + approved(ledger.people).length + ' styles=' + approved(ledger.styles ?? []).length + ' topics=' + (ledger.topics ?? []).filter((t) => t.enabled !== false).length + ' moments=' + approved(ledger.moments).length + ' promptBlock=' + block.length + ' chars');
}
function statusCommand() {
  const l = loadLedger(); const st = fs.existsSync(FILES.state) ? JSON.parse(fs.readFileSync(FILES.state, 'utf8')) : null;
  console.log(JSON.stringify({ lexicon: l.lexicon.length, approvedLexicon: approved(l.lexicon).length, people: l.people.length, styles: (l.styles ?? []).length, approvedStyles: approved(l.styles ?? []).length, topics: (l.topics ?? []).length, moments: l.moments.length, pending: l.candidates.filter((c) => c.status === 'pending').length, candidates: l.candidates.length, lastScan: st }, null, 2));
}

const cmds = { scan: scanCommand, list: listCommand, propose: proposeCommand, approve: approveCommand, reject: rejectCommand, sync: syncCommand, status: statusCommand };
const cmd = process.argv[2] || 'status';
const args = parseArgs(process.argv.slice(3));
if (cmd === 'help' || !cmds[cmd]) { console.log('usage: node scripts/knowledge_curator.mjs <scan|list|propose|approve|reject|sync|status> [options]'); process.exit(cmd === 'help' ? 0 : 2); }
await cmds[cmd](args);
