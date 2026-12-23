import zstandard,json,re
for sess in ['5a498ea2-0a64-4966-b579-288c4a985d2b','98418941-dfb2-45d1-a89f-058bcc6926f4']:
 p=r'C:\Users\ASUS\.dsh\sessions\--D-Work-chat-qqbot-workspace--\session-'+sess+'\session.v4.jsonl.zstd'
 print('\n===== SESSION',sess)
 calls={}
 for line in zstandard.ZstdDecompressor().stream_reader(open(p,'rb')).read().splitlines():
  j=json.loads(line); t=j.get('type'); d=j.get('data',{})
  if t=='tool/call': calls[d.get('callId')]={'name':d.get('name'),'args':d.get('arguments'),'turn':d.get('turn')}; print('CALL',d.get('turn'),d.get('name'),str(d.get('arguments'))[:200])
  if t=='tool/result':
   m=d.get('message',{}); cid=m.get('toolCallId') or m.get('source',{}).get('callId'); c=calls.get(cid,{})
   txt=' '.join(b.get('text','') for b in m.get('content',[]) if isinstance(b,dict)); print('RES',c.get('turn'),c.get('name'),'isError',m.get('isError'),'len',len(txt),'absPath?',('absPath' in txt),'pathLines', len([x for x in txt.splitlines() if 'path=' in x or 'absPath' in x])); print('  HEAD',txt[:160].replace('\n',' ')); print('  TAIL',txt[-200:].replace('\n',' '))