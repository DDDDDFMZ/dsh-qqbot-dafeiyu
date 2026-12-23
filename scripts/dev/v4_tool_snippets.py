import zstandard,json,sys
p=r'C:\Users\ASUS\.dsh\sessions\--D-Work-chat-qqbot-workspace--\session-5a498ea2-0a64-4966-b579-288c4a985d2b\session.v4.jsonl.zstd'
out=open(r'D:\Work\chat\logs\v4-tool-snippets.txt','w',encoding='utf-8')
for line in zstandard.ZstdDecompressor().stream_reader(open(p,'rb')).read().splitlines():
 j=json.loads(line)
 if j.get('type')=='tool/result':
  d=j.get('data',{}); m=d.get('message',{}); cid=m.get('toolCallId','')[-8:]; txt='\n'.join(b.get('text','') for b in m.get('content',[]) if isinstance(b,dict));
  if 'absPath' in txt:
   print('=== send_meme-like result',cid,'===',file=out)
   for l in txt.splitlines():
    if 'absPath' in l or l.strip().startswith('1.') or l.strip().startswith('2.') or l.strip().startswith('3.'): print(l,file=out)
  if 'vision model returned no text' in txt: print('ERR-VISION',cid,file=out)
out.close()