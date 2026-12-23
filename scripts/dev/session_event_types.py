import sys, zstandard, json
from collections import Counter
d=zstandard.ZstdDecompressor()
with open(sys.argv[1],'rb') as f: data=d.stream_reader(f).read()
c=Counter(); rows=[]
for line in data.splitlines():
    try: j=json.loads(line)
    except: continue
    c[j.get('type')]+=1
    if 'system' in str(j.get('type','')) or 'context' in str(j.get('type','')): rows.append(j)
with open(sys.argv[2],'w',encoding='utf-8') as w:
    w.write(str(c)+'\n')
    for j in rows[:30]:
        w.write('--- %s seq %s ---\n' % (j.get('type'), j.get('seq')))
        w.write(json.dumps(j.get('data',{}),ensure_ascii=False)[:20000]+'\n')