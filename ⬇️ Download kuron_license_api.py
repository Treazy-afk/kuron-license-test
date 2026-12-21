"""Standalone KeyAuth verifier for independent simulation projects.

This is NOT an identity provider. It verifies KeyAuth licence status/expiry only.
Use an HTTPS reverse proxy with CORS_ORIGIN configured for your own site.
Do not expose Seller API credentials to clients.
"""
import os
import time
import aiohttp
from aiohttp import web

KEYAUTH_API = 'https://keyauth.win/api/1.3/'
NAME = os.getenv('KEYAUTH_NAME', 'Kuron')
OWNER = os.getenv('KEYAUTH_OWNER_ID', '9BREMQNUB6')
VERSION = os.getenv('KEYAUTH_VERSION', '1.0')
ORIGIN = os.getenv('CORS_ORIGIN', '')
PROJECTS = {x.strip() for x in os.getenv('KURON_PROJECTS', 'portfolio-demo').split(',') if x.strip()}

async def keyauth_call(session, params):
    async with session.get(KEYAUTH_API, params=params, timeout=aiohttp.ClientTimeout(total=12)) as resp:
        if resp.status != 200:
            raise RuntimeError('KeyAuth unavailable')
        result = await resp.json(content_type=None)
        if not isinstance(result, dict):
            raise RuntimeError('Invalid KeyAuth response')
        return result

async def verify(request):
    if ORIGIN and request.headers.get('Origin') != ORIGIN:
        return web.json_response({'valid': False, 'message': 'Origin not allowed'}, status=403)
    try:
        payload = await request.json()
    except Exception:
        return web.json_response({'valid': False, 'message': 'Invalid request'}, status=400)
    key = payload.get('key', '') if isinstance(payload, dict) else ''
    project = payload.get('project', '') if isinstance(payload, dict) else ''
    if not isinstance(key, str) or not 8 <= len(key) <= 100 or project not in PROJECTS:
        return web.json_response({'valid': False, 'message': 'Invalid licence or project'}, status=400)
    try:
        async with aiohttp.ClientSession() as session:
            init = await keyauth_call(session, {'type':'init','name':NAME,'ownerid':OWNER,'ver':VERSION})
            if not init.get('success') or not init.get('sessionid'):
                raise RuntimeError('KeyAuth initialization failed')
            # No client-provided HWID: do not falsely claim device/account binding.
            auth = await keyauth_call(session, {'type':'license','key':key,'sessionid':init['sessionid'],'name':NAME,'ownerid':OWNER,'hwid':''})
        if auth.get('success') is not True:
            return web.json_response({'valid':False,'message':'Licence invalid, expired or unavailable'}, status=403)
        subs = (auth.get('info') or {}).get('subscriptions') or []
        # Require an explicitly reported, unexpired subscription; fail closed.
        expiries=[]
        for sub in subs:
            try:
                expiry=int(sub.get('expiry',sub.get('expiration',0)))
                if expiry > time.time(): expiries.append(expiry)
            except (TypeError,ValueError): pass
        if not expiries:
            return web.json_response({'valid':False,'message':'No verified active subscription'},status=403)
        response=web.json_response({'valid':True,'expiresAt':max(expiries),'project':project})
        response.headers['Cache-Control']='no-store'
        return response
    except (aiohttp.ClientError, TimeoutError, RuntimeError, ValueError):
        return web.json_response({'valid':False,'message':'Verification service unavailable'},status=503)

@web.middleware
async def headers(request, handler):
    if request.method == 'OPTIONS':
        response=web.Response(status=204)
    else:
        response=await handler(request)
    if ORIGIN:
        response.headers['Access-Control-Allow-Origin']=ORIGIN
        response.headers['Access-Control-Allow-Methods']='POST, OPTIONS'
        response.headers['Access-Control-Allow-Headers']='Content-Type'
        response.headers['Vary']='Origin'
    response.headers['Cache-Control']='no-store'
    return response

app=web.Application(middlewares=[headers], client_max_size=2048)
app.router.add_post('/v1/license/verify',verify)
app.router.add_options('/v1/license/verify',verify)
if __name__ == '__main__':
    web.run_app(app, host='0.0.0.0', port=int(os.getenv('PORT','8080')))
