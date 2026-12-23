/**
 * 群历史存储共享模块
 *
 * historyBuffer 中间件需要一个跨调用可访问的 HistoryStore 实例，
 * 以便在回复完成后清空某群的历史缓存（避免下次 @ 时重复组包）。
 *
 * V5.2: 换成 file-backed store；服务重启后「未回复的群消息」仍在，下一次输入
 * 时 judge 与主 Agent 都能看到。文件：<cwd>/../logs/qqbot-group-history.json。
 */
import fs from 'node:fs';
import path from 'node:path';
import { MemoryHistoryStore } from '@tencent-connect/qqbot-nodejs';
let _store = null;
/** File-backed HistoryStore（JSON；key=appId:groupOpenid → HistoryEntry[]） */
export class FileHistoryStore {
    constructor(file) {
        this.file = file;
        this.data = {};
        try {
            if (file && fs.existsSync(file)) {
                const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
                if (raw && typeof raw === 'object' && !Array.isArray(raw)) this.data = raw;
            }
        } catch { this.data = {}; }
    }
    save() {
        try {
            const dir = path.dirname(this.file);
            fs.mkdirSync(dir, { recursive: true });
            const tmp = this.file + '.tmp';
            fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
            fs.renameSync(tmp, this.file);
        } catch { /* persistence is best-effort; never break message handling */ }
    }
    list(key, limit) {
        const arr = Array.isArray(this.data[key]) ? this.data[key] : [];
        return arr.slice(-limit);
    }
    append(key, entry, limit) {
        const arr = Array.isArray(this.data[key]) ? this.data[key] : [];
        if (arr.some((e) => e.messageId === entry.messageId)) return;
        arr.push(entry);
        if (arr.length > limit) arr.splice(0, arr.length - limit);
        this.data[key] = arr;
        this.save();
    }
    clear(key) {
        delete this.data[key];
        this.save();
    }
    size() { return Object.keys(this.data).length; }
}
/** 获取共享历史存储（单例）。首次传入 file 时采用持久化实现，否则保持内存实现。 */
export function getHistoryStore(file) {
    if (!_store) {
        _store = file ? new FileHistoryStore(file) : new MemoryHistoryStore();
    }
    return _store;
}
/** 用 appId 前缀隔离群历史（单账号下等价于 groupOpenid，保留多账号扩展） */
export function historyGroupKey(appId, groupId) {
    return `${appId}:${groupId}`;
}
/** 清空群历史（回复后调用，避免下次 @ 时重复组包） */
export function clearGroupHistory(appId, groupId) {
    try { _store?.clear?.(historyGroupKey(appId, groupId)); } catch { /* best effort */ }
}
