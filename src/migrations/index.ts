import * as migration_20260122_205052 from './20260122_205052';
import * as migration_20260930_172310_sync_schema_drift from './20260930_172310_sync_schema_drift';
import * as migration_20260930_184201_add_ai_action_kind from './20260930_184201_add_ai_action_kind';
import * as migration_20261001_095758_add_media_object_key from './20261001_095758_add_media_object_key';
import * as migration_20261002_082431_competitor_prices from './20261002_082431_competitor_prices';
import * as migration_20261021_104936_add_media_provenance from './20261021_104936_add_media_provenance';
import * as migration_20261021_171502_add_ai_conversations from './20261021_171502_add_ai_conversations';
import * as migration_20261202_194124_add_subscribers from './20261202_194124_add_subscribers';
import * as migration_20261202_203512_add_promo_codes from './20261202_203512_add_promo_codes';
import * as migration_20261227_232025_storefront_ux_tunisia from './20261227_232025_storefront_ux_tunisia';

export const migrations = [
  {
    up: migration_20260122_205052.up,
    down: migration_20260122_205052.down,
    name: '20260122_205052',
  },
  {
    up: migration_20260930_172310_sync_schema_drift.up,
    down: migration_20260930_172310_sync_schema_drift.down,
    name: '20260930_172310_sync_schema_drift',
  },
  {
    up: migration_20260930_184201_add_ai_action_kind.up,
    down: migration_20260930_184201_add_ai_action_kind.down,
    name: '20260930_184201_add_ai_action_kind',
  },
  {
    up: migration_20261001_095758_add_media_object_key.up,
    down: migration_20261001_095758_add_media_object_key.down,
    name: '20261001_095758_add_media_object_key',
  },
  {
    up: migration_20261002_082431_competitor_prices.up,
    down: migration_20261002_082431_competitor_prices.down,
    name: '20261002_082431_competitor_prices',
  },
  {
    up: migration_20261021_104936_add_media_provenance.up,
    down: migration_20261021_104936_add_media_provenance.down,
    name: '20261021_104936_add_media_provenance',
  },
  {
    up: migration_20261021_171502_add_ai_conversations.up,
    down: migration_20261021_171502_add_ai_conversations.down,
    name: '20261021_171502_add_ai_conversations',
  },
  {
    up: migration_20261202_194124_add_subscribers.up,
    down: migration_20261202_194124_add_subscribers.down,
    name: '20261202_194124_add_subscribers',
  },
  {
    up: migration_20261202_203512_add_promo_codes.up,
    down: migration_20261202_203512_add_promo_codes.down,
    name: '20261202_203512_add_promo_codes',
  },
  {
    up: migration_20261227_232025_storefront_ux_tunisia.up,
    down: migration_20261227_232025_storefront_ux_tunisia.down,
    name: '20261227_232025_storefront_ux_tunisia'
  },
];
