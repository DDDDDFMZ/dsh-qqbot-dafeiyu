import sys, zstandard, json
d=zstandard.ZstdDecompressor()
with open(sys.argv[1],'rb') as f: data=d.stream_reader(f).read()
out=open(sys.argv[2],'w',encoding='utf-8')
for line in data.splitlines():
    j=json.loads(line); t=j.get('type')
    if t=='system/message':
        m=j['data']['message']; print('SECTION COUNT',len(m.get('source',{}).get('sections',[])),file=out)
        for s in m.get('source',{}).get('sections',[]): print(s,file=out)
        for i,b in enumerate(m.get('content',[])): print('BLOCK',i,'LEN',len(b.get('text','')),'HEAD',repr(b.get('text','')[:160]),file=out)
    elif t=='request/header':
        print('REQUEST HEADER KEYS',list(j.get('data',{}).keys()),file=out); print(json.dumps(j.get('data',{}),ensure_ascii=False)[:6000],file=out)
    elif t=='agent-preset/selected': print('PRESET SELECTED',json.dumps(j.get('data',{}),ensure_ascii=False)[:500],file=out)
    elif t=='assistant/message':
        m=j['data']['message']; print('ASSISTANT', [ (b.get('type'), (b.get('text','')[:400])) for b in m.get('content',[])],file=out)
out.close()