"""Small read-only smoke check for a site you own. No load test or credential guessing."""
import sys, urllib.request, urllib.error
if len(sys.argv)!=2:
    raise SystemExit("Usage: python security-smoke.py https://your-staging-host/")
base=sys.argv[1].rstrip('/')+'/'
def get(path):
    try: r=urllib.request.urlopen(base+path,timeout=15)
    except urllib.error.HTTPError as exc: r=exc
    with r: return r.code,r.headers
errors=[]
for path in ['database/cai_dat_moi.sql','config/database.php','composer.json','.git/HEAD','.htaccess','docs/V16.md','deploy/router.php','admin/api/tong-quan.php','views/index.html','views/bao-tri.php']:
    status,_=get(path)
    if status not in (403,404): errors.append(f'{path}: expected 403/404, got {status}')
for path in ['index.html','api.php?action=session']:
    status,h=get(path)
    if status!=200: errors.append(f'{path}: expected 200, got {status}')
    for name in ('X-Content-Type-Options','X-Frame-Options','Content-Security-Policy'):
        if not h.get(name): errors.append(f'{path}: missing {name}')
    if base.startswith('https://') and not h.get('Strict-Transport-Security'): errors.append(f'{path}: missing HSTS')
    if path.startswith('api') and 'no-store' not in h.get('Cache-Control',''): errors.append(f'{path}: missing no-store')
print('\n'.join(errors) if errors else 'PASS: public endpoints, protected paths and security headers')
sys.exit(bool(errors))
