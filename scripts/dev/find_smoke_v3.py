import os,zstandard
root=r'C:\Users\ASUS\.dsh\sessions\--D-Work-chat--'
for dp,dn,fn in os.walk(root):
 for f in fn:
  if f=='session.v4.jsonl.zstd':
   p=os.path.join(dp,f); dat=zstandard.ZstdDecompressor().stream_reader(open(p,'rb')).read().decode('utf-8','ignore')
   if '八股鱼' in dat or '网感' in dat:
    print(len(dat), os.stat(p).st_mtime, '网感' in dat, '八股鱼' in dat, p)