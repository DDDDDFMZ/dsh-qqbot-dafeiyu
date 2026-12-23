import zstandard,json
p=r'C:\Users\ASUS\.dsh\sessions\--D-Work-chat-qqbot-workspace--\session-5a498ea2-0a64-4966-b579-288c4a985d2b\session.v4.jsonl.zstd'
data=zstandard.ZstdDecompressor().stream_reader(open(p,'rb')).read().splitlines()
seen={}
for line in data:
 j=json.loads(line); t=j.get('type')
 if t in ('user/message','assistant/message','system/message') and seen.get(t,0)<2:
  d=j.get('data',{}); print('TYPE',t,'dataKeys',list(d.keys())); print('hasMessage',('message' in d), 'message.role', (d.get('message') or {}).get('role')); print('content types', [b.get('type') for b in (d.get('content') or (d.get('message') or {}).get('content') or [])][:5]); seen[t]=seen.get(t,0)+1