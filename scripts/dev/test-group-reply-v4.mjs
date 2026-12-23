import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
const policyUrl = pathToFileURL("C:/Users/ASUS/.dsh/profiles/qqbot/node_modules/@tencent-connect/dsh-qqbot/lib/features/group-reply-policy.js").href;
const stubUrl = pathToFileURL("D:/Work/chat/scripts/dev/dsh-llm-stub-v3.mjs").href;
registerHooks({ resolve(specifier, context, nextResolve) { if (specifier === "@deepseek-ai/dsh-llm") return { url: stubUrl, shortCircuit: true }; return nextResolve(specifier, context); } });
const mod = await import(policyUrl);
let captured;
const events = [
  { type: "user/message", data: { role: "user", source: { kind: "user" }, content: [{ type: "text", text: "[DFMZ (owner)] 哈哈" }] } },
  { type: "user/message", data: { role: "user", source: { kind: "latest-reminder" }, content: [{ type: "text", text: "<system-reminder>time</system-reminder>" }] } },
  { type: "assistant/message", data: { message: { role: "assistant", content: [{ type: "reasoning", text: "think" }, { type: "text", text: "笑啥" }] } } },
  { type: "user/message", data: { role: "user", source: { kind: "user" }, content: [{ type: "text", text: "[魂魄 (member)] 宿傩和五条悟谁厉害" }] } },
];
const manager = {
  getEffectiveModel: () => ({ provider: "fake", model: "fake" }),
  getSessionRecord: () => ({ agent: { session: {} } }),
  host: { sessionEvents: () => events },
};
const config = { groupSmartReply: true, requireMention: false, messageHandlingMode: "interrupt", access: { c2cAllow: ["owner"] }, cwd: "D:/Work/chat/scripts/dev/testtmp" };
const logger = { info(){}, warn(){}, debug(){}, error(){} };
const state = { mention: { wasMentioned: false }, history: [] };
const ctx = { message: { kind: "group", groupOpenid: "g1", senderId: "member", senderName: "魂魄", content: "宿傩和五条悟谁厉害", attachments: [] }, state, replyTarget: { targetId: "g1" }, signal: new AbortController().signal };
const llm = { stream: async function* (options) { captured = options; yield { type: "text-delta", text: "{\"decision\":\"silent\"}" }; yield { type: "finish", reason: { kind: "stop" } }; }, resolveModelInfo: async () => ({ reasoning: { efforts: [{ id: "off" }] } }) };
const pluginCtx = { get: (name) => name === "llm" ? llm : undefined };
let nextCalled = false;
const gate = mod.createGroupReplyGate({ config, manager, logger, pluginCtx });
await gate(ctx, async () => { nextCalled = true; });
assert.equal(nextCalled, false, "silent stops before next");
const input = JSON.parse(captured.messages[0].content[0].text);
assert.equal(input.recentConversation.length, 3, "reminder should be filtered");
assert.deepEqual(input.recentConversation.map((x) => x.role), ["group", "assistant", "group"]);
assert.match(input.recentConversation[0].text, /哈哈/);
assert.equal(input.recentConversation[1].text, "笑啥");
assert.match(input.recentConversation[2].text, /宿傩/);
assert.equal(captured.reasoningEffort, "off");
console.log("GROUP_REPLY_V4_CONTEXT_TEST_OK", input.recentConversation.length);
