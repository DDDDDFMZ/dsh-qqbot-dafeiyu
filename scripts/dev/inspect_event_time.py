import zstandard,json,datetime
p=r'C:\Users\ASUS\.dsh\sessions\--D-Work-chat-qqbot-workspace--\session-b4547335-66bd-445c-9a25-2552ca71b41f\session.v4.jsonl.zstd'
lines=zstandard.ZstdDecompressor().stream_reader(open(p,'rb')).read().splitlines()
n=0
for line in lines:
 j=json.loads(line); t=j.get('type')
 if t in ('user/message','assistant/message'):
  print(t,'seq',j.get('seq'),'time',j.get('time'),'type',type(j.get('time')).__name__,'dataKeys',list(j.get('data',{}).keys())); n+=1
  if n>=12: break