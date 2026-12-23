import zstandard,json
p=r'C:\Users\ASUS\.dsh\sessions\--D-Work-chat-qqbot-workspace--\session-5a498ea2-0a64-4966-b579-288c4a985d2b\session.v4.jsonl.zstd'
out=open(r'D:\Work\chat\logs\v4-send-meme-result-shape.txt','w',encoding='utf-8')
lines=zstandard.ZstdDecompressor().stream_reader(open(p,'rb')).read().splitlines()
ids=set()
for line in lines:
 j=json.loads(line)
 if j.get('type')=='tool/call' and j.get('data',{}).get('name')=='send_meme': ids.add(j['data']['callId'])
print('ids',ids,file=out)
for line in lines:
 j=json.loads(line)
 if j.get('type')=='tool/result':
  d=j.get('data',{}); m=d.get('message',{}); cid=m.get('toolCallId')
  if cid in ids:
   print('data keys',list(d.keys()),file=out); print('message keys',list(m.keys()),file=out); print('content blocks',[(b.get('type'),list(b.keys()),len(b.get('text',''))) for b in m.get('content',[])],file=out)
   for k,v in d.items():
    if k!='message': print('EXTRA',k,json.dumps(v,ensure_ascii=False)[:1000],file=out)
   for k,v in m.items():
    if k!='content': print('MSG-EXTRA',k,json.dumps(v,ensure_ascii=False)[:1000],file=out)
   txt='\n'.join(b.get('text','') for b in m.get('content',[]) if isinstance(b,dict)); print('ABS LINES',[l[:1000] for l in txt.splitlines() if 'absPath' in l or 'abs_path' in l],file=out)
out.close()