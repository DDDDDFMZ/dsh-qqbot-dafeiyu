import zstandard,json
p=r'C:\Users\ASUS\.dsh\sessions\--D-Work-chat-qqbot-workspace--\session-b4547335-66bd-445c-9a25-2552ca71b41f\session.v4.jsonl.zstd'
for line in zstandard.ZstdDecompressor().stream_reader(open(p,'rb')).read().splitlines():
 j=json.loads(line)
 if j.get('type')=='user/message' and j.get('seq',0)>=1410:
  print('SEQ',j.get('seq'),'TIME',j.get('time'),'KEYS',list(j.get('data',{}).keys()))
  d=j.get('data',{}); print('role',d.get('role'),'source',d.get('source'))
  print('CONTENT',json.dumps(d.get('content'),ensure_ascii=False)[:5000])
  print('ENVELOPE?',str(d.get('envelope'))[:1000], 'state?', str(d.get('state'))[:300])