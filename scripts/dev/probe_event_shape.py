import zstandard,json
p=r'C:\Users\ASUS\.dsh\sessions\--D-Work-chat-qqbot-workspace--\session-5a498ea2-0a64-4966-b579-288c4a985d2b\session.v4.jsonl.zstd'
data=zstandard.ZstdDecompressor().stream_reader(open(p,'rb')).read().splitlines()
shown=0
for line in data:
 j=json.loads(line)
 if j.get('type')=='user/message':
  print('KEYS',list(j.keys()))
  print('DATA KEYS',list(j.get('data',{}).keys()))
  print(json.dumps({k:j.get(k) for k in ['type','seq','source','channel','timestamp']},ensure_ascii=False)[:500])
  d=j.get('data',{}); print('data.source',d.get('source')); print('data.msgkeys',list(d.keys()))
  print('preview',json.dumps(d,ensure_ascii=False)[:700])
  shown+=1
  if shown>=3: break