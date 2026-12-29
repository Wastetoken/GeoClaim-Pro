"""Local, read-only GeoClaim archive service and static site."""
import functools,http.server,json,os,pathlib,re,sys,threading,time,urllib.parse as parse,urllib.request as request,webbrowser

ROOT=pathlib.Path(__file__).resolve().parent
STATES=json.loads((ROOT/'states.json').read_text())
LOC='https://www.loc.gov/'
NE='https://nebnewspapers.unl.edu'
IA='https://archive.org/'
PATHS={'Papers':'collections/chronicling-america/','Photos':'photos/','Maps':'maps/','Oral histories':'collections/federal-writers-project/'}
locks={key:threading.Lock() for key in ['www.loc.gov','nebnewspapers.unl.edu','archive.org']}
times={}
def read(url,params):
    host=parse.urlsplit(url).hostname
    with locks[host]:
        time.sleep(max(0,1.25-(time.monotonic()-times.get(host,0))))
        times[host]=time.monotonic()
        req=request.Request(url+'?'+parse.urlencode(params),headers={'User-Agent':'GeoClaim-local-research/1.0 (individual archival search)'})
        with request.urlopen(req,timeout=22) as response:
            return json.loads(response.read(12000000))
def first(v):
    return str(v[0] if isinstance(v,list) and v else v or '')
def safe(url):
    return re.sub('^http:', 'https:',url) if re.match(r'^https?://(www\.loc\.gov|tile\.loc\.gov)/',url) else ''
def excerpt(text,q):
    s=' '.join(text.split())
    i=max(s.casefold().find(q.casefold())-140,0)
    return s[i:i+500]
@functools.lru_cache(maxsize=80)
def results(src,q,state):
    if src in PATHS:
        params=dict(q=q,fo='json',c=10)
        if src=='Papers':
            params['c']=5
            if state:params['fa']='location_state:'+STATES[state].lower()
        data=read(LOC+PATHS[src],params)
        return [dict(title=r['title'],date=r.get('date') or '',excerpt=excerpt(first(r.get('description')),q),url=safe(r.get('id','')),image=safe((r.get('image_url') or [''])[-1]),kind=src,source='Library of Congress',term=q) for r in data['results'] if safe(r.get('id','')) and not r.get('access_restricted')]
    if src=='Regional':
        data=read(NE+'/search/pages/results/',dict(andtext=q,sort='relevance',format='json'))
        return [dict(title=r['title']+' · p. '+str(r.get('page') or r['sequence']),date=r['id'].split('/')[3],excerpt=excerpt(r.get('ocr_eng',''),q),url=NE+r['id'],pdf=NE+r['id'].rstrip('/')+'.pdf',kind='Newspaper',source='Nebraska Newspapers · UNL',term=q) for r in data['items'] if r['id'].startswith('/lccn/')]
    if src=='Books':
        words=' '.join(re.findall(r'[\w-]+',q))
        data=read(IA+'advancedsearch.php',{'q':f'("{words}") AND mediatype:texts AND NOT access-restricted-item:true','fl[]':'identifier,title,year,description','rows':25,'output':'json'})
        return [dict(title=first(r.get('title')),date=str(r.get('year','')),excerpt=excerpt(re.sub('<[^>]*>',' ',first(r.get('description'))),q),url=IA+'details/'+parse.quote(r['identifier'],safe=''),kind='Text',source='Internet Archive',term=q) for r in data['response']['docs']]
    raise ValueError('unknown catalog')
class Handler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        url=parse.urlsplit(self.path)
        if url.path!='/api/history':return super().do_GET()
        params=dict(parse.parse_qsl(url.query))
        q=params.get('q','').strip()
        state=params.get('state','')
        if not 2<=len(q)<=120 or (state and state not in STATES):return self.send_error(400)
        try:data=json.dumps(results(params.get('src',''),q,state)).encode()
        except Exception as e:
            print('Catalog unavailable:',e)
            return self.send_error(502,'Catalog unavailable')
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
if __name__=='__main__':
    os.chdir(ROOT/'dist')
    with http.server.ThreadingHTTPServer(('127.0.0.1',4291),Handler) as server:
        url='http://127.0.0.1:4291/'
        print('Open',url,'and keep this window open. Press Ctrl+C to stop.')
        if '--no-browser' not in sys.argv:webbrowser.open(url)
        try:server.serve_forever()
        except KeyboardInterrupt:pass
