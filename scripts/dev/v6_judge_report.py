import json
ls=[json.loads(x) for x in open(r'D:\Work\chat\logs\qqbot-group-reply.log',encoding='utf-8') if x.strip()]
a=[x for x in ls if x.get('ts','')>='2026-12-23T15:39']
out=[]
for x in a:
 if x.get('event')=='gate': out.append('\nGATE '+x['ts']+' hist='+str(x.get('history'))+' quote='+str(x.get('hasQuote'))+' | '+x.get('preview',''))
 elif x.get('event')=='decision': out.append('  -> '+x.get('decision','')+' | '+(x.get('text','') or '')[:140])
 elif x.get('event') in ('error','preload-session'): out.append('  !! '+json.dumps(x,ensure_ascii=False)[:300])
open(r'D:\Work\chat\logs\v6-judge-decisions.txt','w',encoding='utf-8').write('\n'.join(out))