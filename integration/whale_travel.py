import json
import os
from pathlib import Path
import time
from datetime import datetime

DEFAULT_PACK = Path(r'E:\WhaleTown-Isolated\WhaleTravel\examples\day-pack.json')
FORBIDDEN = {
    'authorization', 'cookie', 'cookies', 'token', 'tokens', 'apikey', 'apitoken',
    'secret', 'credential', 'credentials', 'liveactor', 'clienttoken', 'sessionid',
    'residents', 'leaderboard', 'points', 'points_ledger', 'activity_intervals',
    'comments', 'rawcomments', 'rawsnapshot', 'database', 'sqlite',
}


def _scan(value):
    if isinstance(value, list):
        for item in value:
            _scan(item)
    elif isinstance(value, dict):
        for key, child in value.items():
            if key.lower() in FORBIDDEN:
                raise ValueError('travel_public_boundary')
            _scan(child)


def load_travel():
    configured = os.environ.get('WHALE_TRAVEL_PACK')
    path = Path(configured) if configured else DEFAULT_PACK
    if path.is_symlink() or path.stat().st_size > 2 * 1024 * 1024:
        raise ValueError('travel_pack_bound')
    pack = json.loads(path.read_text(encoding='utf-8'))
    if pack.get('schemaVersion') != 'town-day-pack.v1':
        raise ValueError('travel_pack_version')
    if not pack.get('validUntil') or time.time() >= datetime.fromisoformat(pack['validUntil'].replace('Z', '+00:00')).timestamp():
        raise ValueError('travel_pack_expired')
    _scan(pack)
    if not pack.get('facts') or not pack.get('routes'):
        raise ValueError('travel_pack_empty')
    return pack
