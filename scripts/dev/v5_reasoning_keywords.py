import zstandard,json
p=r'C:\Users\ASUS\.dsh\sessions\--D-Work-chat-qqbot-workspace--\session-b4547335-66bd-445c-9a25-2552ca71b41f\session.v4.jsonl.zstd'
out=open(r'D:\Work\chat\logs\v5-reasoning-keywords.txt','w',encoding='utf-8')
for line in zstandard.ZstdDecompressor().stream_reader(open(p,'rb')).read().splitlines():
 j=json.loads(line)
 if j.get('type')=='assistant/message':
  d=j.get('data',{}); m=d.get('message',{}); blocks=m.get('content',[])
  for b in blocks:
   if b.get('type')=='reasoning':
    t=b.get('text','')
    if ('必须' in t and ('输出' in t or '回答' in t or '回复' in t)) or '不能沉默' in t or '不能空' in t or '不能什么都不' in t or ('必须' in t and '说' in t):
     print('--- turn',d.get('turn'),'step',d.get('step'),'---',file=out); print(t[:2500],file=out)
out.close()