import sys, zstandard, json
d=zstandard.ZstdDecompressor()
data=d.stream_reader(open(sys.argv[1],'rb')).read()
for line in data.splitlines():
    j=json.loads(line)
    if j.get('type')=='request/header':
        ts=j['data']['header'].get('tools',[])
        print('TOOLS',len(ts), [t.get('name') for t in ts])
    if j.get('type')=='system/message':
        print('SECTIONS',[s['name'] for s in j['data']['message']['source']['sections']])