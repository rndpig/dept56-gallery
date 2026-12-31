import urllib.request as u,json
B='https://firestore.googleapis.com/v1/projects/dept56-gallery/databases/(default)/documents/'
val=lambda v:next(iter(v.values()))
out=[]
for c in('houses','accessories'):
    t=''
    while 1:
        d=json.load(u.urlopen(B+c+'?pageSize=300'+(f'&pageToken={t}' if t else ''),timeout=30))
        for r in d.get('documents',[]): f={k:val(v) for k,v in r['fields'].items() if not isinstance(val(v),dict)};out.append(dict(kind=c[:-1] if c=='houses' else 'accessory',id=r['name'].split('/')[-1],**f))
        t=d.get('nextPageToken')
        if not t:break
json.dump(out,open('catalog.json','w'),indent=1);print(len(out),{k:str(v)[:80] for k,v in out[0].items()})
for k in('house','accessory'): print('\n##',k,'; '.join(sorted(x['name'] for x in out if x['kind']==k)))
