import sys,zstandard,json
d=zstandard.ZstdDecompressor(); data=d.stream_reader(open(sys.argv[1],'rb')).read(); out=open(sys.argv[2],'w',encoding='utf-8')
for line in data.splitlines():
    j=json.loads(line); t=j.get('type'); dat=j.get('data',{})
    if t=='user/message':
        ct=dat.get('content',[]); txt='\n'.join(b.get('text','') for b in ct if isinstance(b,dict))
        if not txt: txt=json.dumps(ct,ensure_ascii=False)
        print('=== USER seq',j.get('seq'),'source=',json.dumps(dat.get('source',{}),ensure_ascii=False)[:200],'===',file=out)
        print(txt,file=out)
    elif t=='tool/call':
        print('=== TOOLCALL seq',j.get('seq'),'name=',dat.get('name') or dat.get('toolName'),'===',file=out)
        print(json.dumps(dat,ensure_ascii=False)[:3000],file=out)
    elif t=='tool/result':
        print('=== TOOLRESULT seq',j.get('seq'),'===',file=out)
        print(json.dumps(dat,ensure_ascii=False)[:3000],file=out)
    elif t=='assistant/message':
        m=dat.get('message',{}); txt='\n'.join(b.get('text','') for b in m.get('content',[]) if isinstance(b,dict) and b.get('type')=='text')
        if txt: print('=== ASSISTANT seq',j.get('seq'),'===\n'+txt,file=out)
out.close()