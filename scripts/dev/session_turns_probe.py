import sys,zstandard,json
d=zstandard.ZstdDecompressor(); data=d.stream_reader(open(sys.argv[1],'rb')).read()
out=open(sys.argv[2],'w',encoding='utf-8')
turn=None
for line in data.splitlines():
 j=json.loads(line); t=j.get('type'); dat=j.get('data',{})
 if t=='turn/start':
  turn=dat.get('turn'); print('TURN',turn,'seq',j.get('seq'),file=out)
 if t=='user/message':
  txt=' '.join(b.get('text','') for b in dat.get('content',[]) if isinstance(b,dict));
  if '<system-reminder>' not in txt: print('  U:',txt.replace('\n',' ')[:400],file=out)
 if t=='assistant/message':
  txt=' '.join(b.get('text','') for b in dat.get('message',{}).get('content',[]) if isinstance(b,dict) and b.get('type')=='text');
  if txt: print('  A:',txt.replace('\n',' ')[:400],file=out)
out.close()