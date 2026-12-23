import os,zstandard,json
root=r'C:\Users\ASUS\.dsh\sessions\--D-Work-chat-qqbot-workspace--'
for dp,dn,fn in os.walk(root):
 for f in fn:
  if f=='session.v4.jsonl.zstd':
   p=os.path.join(dp,f); data=zstandard.ZstdDecompressor().stream_reader(open(p,'rb')).read().decode('utf-8','ignore')
   print('FILE',dp,'chars',len(data),'has<@',data.count('<@'),'has去找',data.count('去找'))
   for line in data.splitlines():
    if '<@' in line or '去找' in line:
     try:
      j=json.loads(line); print(' ',j.get('type'),j.get('seq'),'len',len(line))
     except: pass