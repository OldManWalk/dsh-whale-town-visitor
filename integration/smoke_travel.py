import json
import os
import sys
from unittest.mock import patch

sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'game'))

from app.core.dsh_town_plugin import TownReadPlugin
from app.core.whale_travel import load_travel
from scripts.dsh_town_mcp import handle

context = {
    'dialogue': {'focus': {'kind': 'ambient_host', 'facts': {}}},
    'session_id': 'synthetic-travel-validation',
    'viewer_state': {},
    'resources': {},
}
plugin = TownReadPlugin(context, '今天天气怎么样', ttl=12)
definitions = plugin.definitions()
print(json.dumps({'module': __import__('app.core.dsh_town_plugin', fromlist=['x']).__file__, 'definitions': definitions}, ensure_ascii=False))
assert 'town.travel' in [tool['name'] for tool in definitions]
pack = plugin.call('town.travel')
assert pack['schema_version'] == 1
assert pack['facts']['schemaVersion'] == 'town-day-pack.v1'
assert pack['facts']['facts'] and pack['facts']['routes']
assert 'residents' not in pack['facts']
assert 'leaderboard' not in pack['facts']
listed = handle(plugin, {'jsonrpc': '2.0', 'id': 1, 'method': 'tools/list'})
assert 'town.travel' in [tool['name'] for tool in listed['result']['tools']]
called = handle(plugin, {'jsonrpc': '2.0', 'id': 2, 'method': 'tools/call', 'params': {'name': 'town.travel', 'arguments': {}}})
assert called['result']['content'][0]['type'] == 'text'
payload = json.loads(called['result']['content'][0]['text'])
assert payload['data']['facts']['schemaVersion'] == 'town-day-pack.v1'
with patch('app.core.whale_travel.time.time', return_value=4102444800):
    try:
        load_travel()
    except ValueError as error:
        assert str(error) == 'travel_pack_expired'
    else:
        raise AssertionError('过期内容包未被拒绝')
print(json.dumps({
    'tools': [tool['name'] for tool in definitions],
    'date': pack['facts']['date'],
    'facts': len(pack['facts']['facts']),
    'routes': len(pack['facts']['routes']),
    'mcp': 'tools/list + tools/call passed',
    'expired': 'rejected',
    'public_boundary': 'no residents or leaderboard',
}, ensure_ascii=False, indent=2))
