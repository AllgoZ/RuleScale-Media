import * as migration_20260730_041032_initial_schema from './20260730_041032_initial_schema';
import * as migration_20260803_091008_add_portfolio_collection from './20260803_091008_add_portfolio_collection';
import * as migration_20260805_150921_add_influencer_applications from './20260805_150921_add_influencer_applications';
import * as migration_20260805_160816_add_influencer_social_followers from './20260805_160816_add_influencer_social_followers';
import * as migration_20260808_084309_enable_user_api_keys from './20260808_084309_enable_user_api_keys';
import * as migration_20261024_140605_add_post_featured_image_url from './20261024_140605_add_post_featured_image_url';
import * as migration_20261130_071819_add_reels_collection from './20261130_071819_add_reels_collection';
import * as migration_20261222_083430_add_demo_sites from './20261222_083430_add_demo_sites';
import * as migration_20261228_101517_add_shop from './20261228_101517_add_shop';
import * as migration_20261228_102327_add_shop_orders from './20261228_102327_add_shop_orders';
import * as migration_20261228_113618_shop_note_and_whatsapp from './20261228_113618_shop_note_and_whatsapp';

export const migrations = [
  {
    up: migration_20260730_041032_initial_schema.up,
    down: migration_20260730_041032_initial_schema.down,
    name: '20260730_041032_initial_schema',
  },
  {
    up: migration_20260803_091008_add_portfolio_collection.up,
    down: migration_20260803_091008_add_portfolio_collection.down,
    name: '20260803_091008_add_portfolio_collection',
  },
  {
    up: migration_20260805_150921_add_influencer_applications.up,
    down: migration_20260805_150921_add_influencer_applications.down,
    name: '20260805_150921_add_influencer_applications',
  },
  {
    up: migration_20260805_160816_add_influencer_social_followers.up,
    down: migration_20260805_160816_add_influencer_social_followers.down,
    name: '20260805_160816_add_influencer_social_followers',
  },
  {
    up: migration_20260808_084309_enable_user_api_keys.up,
    down: migration_20260808_084309_enable_user_api_keys.down,
    name: '20260808_084309_enable_user_api_keys',
  },
  {
    up: migration_20261024_140605_add_post_featured_image_url.up,
    down: migration_20261024_140605_add_post_featured_image_url.down,
    name: '20261024_140605_add_post_featured_image_url',
  },
  {
    up: migration_20261130_071819_add_reels_collection.up,
    down: migration_20261130_071819_add_reels_collection.down,
    name: '20261130_071819_add_reels_collection',
  },
  {
    up: migration_20261222_083430_add_demo_sites.up,
    down: migration_20261222_083430_add_demo_sites.down,
    name: '20261222_083430_add_demo_sites',
  },
  {
    up: migration_20261228_101517_add_shop.up,
    down: migration_20261228_101517_add_shop.down,
    name: '20261228_101517_add_shop',
  },
  {
    up: migration_20261228_102327_add_shop_orders.up,
    down: migration_20261228_102327_add_shop_orders.down,
    name: '20261228_102327_add_shop_orders',
  },
  {
    up: migration_20261228_113618_shop_note_and_whatsapp.up,
    down: migration_20261228_113618_shop_note_and_whatsapp.down,
    name: '20261228_113618_shop_note_and_whatsapp'
  },
];
