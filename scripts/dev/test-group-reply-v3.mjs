import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
const policyUrl = pathToFileURL("C:/Users/ASUS/.dsh/profiles/qqbot/node_modules/@tencent-connect/dsh-qqbot/lib/features/group-reply-policy.js").href;
const stubUrl = pathToFileURL("D:/Work/chat/scripts/dev/dsh-llm-stub-v3.mjs").href;
registerHooks({ resolve(specifier, context, nextResolve) { if (specifier === "@deepseek-ai/dsh-llm") return { url: stubUrl, shortCircuit: true }; return nextResolve(specifier, context); } });
const mod = await import(policyUrl);
assert.equal(mod.parseGroupReplyDecision("{\"decision\":\"reply\"}"), "reply");
assert.equal(mod.parseGroupReplyDecision("{\"decision\":\"silent\"}"), "silent");
assert.equal(mod.parseGroupReplyDecision("reply"), undefined);
assert.equal(mod.parseGroupReplyDecision("{\"decision\":\"maybe\"}"), undefined);
function harness(decision, opts = {}) {
  const state = { mention: { wasMentioned: !!opts.mentioned }, history: [] };
  let stopped; let nextCalls = 0; let llmCalls = 0;
  const ctx = {
    message: { kind: opts.kind ?? "group", groupOpenid: "group1", senderId: "user1", senderName: "阿明", content: opts.content ?? "今天吃点啥", attachments: [], senderIsBot: false },
    state, replyTarget: { targetId: "group1" }, signal: new AbortController().signal,
    stop(reason) { stopped = reason; },
  };
  const config = { groupSmartReply: opts.smart ?? true, requireMention: opts.requireMention ?? false, messageHandlingMode: "interrupt", access: { c2cAllow: ["ownerid"] }, cwd: "D:/Work/chat/scripts/dev/testtmp" };
  const manager = { getEffectiveModel: () => ({ provider: "fake", model: "fake" }), getSessionRecord: () => undefined };
  const logger = { info(){}, warn(){}, debug(){}, error(){} };
  const llm = { stream: async function* (options) { llmCalls++; if (opts.throw) throw new Error("boom"); yield { type: "text-delta", text: decision }; yield { type: "finish", reason: { kind: "stop" } }; }, resolveModelInfo: async () => ({ reasoning: { efforts: [{ id: "low" }] } }) };
  const pluginCtx = { get: (name) => name === "llm" ? llm : undefined };
  const gate = mod.createGroupReplyGate({ config, manager, logger, pluginCtx });
  const run = async () => { await gate(ctx, async () => { nextCalls++; }); return { stopped, nextCalls, llmCalls, state }; };
  return { run, get state() { return state; } };
}
let h = harness("{\"decision\":\"silent\"}"); let r = await h.run(); assert.equal(r.stopped, "group-reply:silent"); assert.equal(r.nextCalls, 0); assert.equal(r.llmCalls, 1);
h = harness("{\"decision\":\"reply\"}"); r = await h.run(); assert.equal(r.stopped, undefined); assert.equal(r.nextCalls, 1); assert.equal(r.state.groupSmartReplyAccepted, true);
h = harness("not-json"); r = await h.run(); assert.equal(r.nextCalls, 1, "invalid decision fails open");
h = harness("x", {throw: true}); r = await h.run(); assert.equal(r.nextCalls, 1, "llm error fails open");
h = harness("x", {mentioned: true}); r = await h.run(); assert.equal(r.nextCalls, 1); assert.equal(r.llmCalls, 0, "mentioned bypasses judge");
h = harness("x", {smart: false}); r = await h.run(); assert.equal(r.nextCalls, 1); assert.equal(r.llmCalls, 0);
h = harness("x", {kind: "c2c"}); r = await h.run(); assert.equal(r.nextCalls, 1); assert.equal(r.llmCalls, 0);
h = harness("x", {requireMention: true}); r = await h.run(); assert.equal(r.nextCalls, 1); assert.equal(r.llmCalls, 0);
console.log("GROUP_REPLY_V3_TESTS_OK", 12);