import { readFileSync, writeFileSync } from 'node:fs';
import { checkSite } from './src/config.mjs';

const [action, id, origin, name, support] = process.argv.slice(2);
if (!/^[a-z][a-z0-9-]{1,30}$/.test(id)) throw Error('Specify a lowercase site id');
const path = new URL('./sites/' + id + '.json', import.meta.url);
const read = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url)));
const serialize = (x) => JSON.stringify(x, null, 2) + '\n';
if (action === 'new') {
  if (!name || !support || !origin)
    throw Error('Usage: node site.mjs new id https://domain Name contact@domain');
  const site = checkSite({
    ...read('./sites/example.json'),
    id,
    origin,
    name,
    support,
    description: 'Submit a tool for consideration by ' + name + '.',
    categories: [{ id: 'general', title: 'Tools', pages: { '/': 'Home' } }],
  });
  writeFileSync(path, serialize(site), { flag: 'wx' });
  console.log(
    'Created sites/' +
      id +
      '.json. Review categories, prices and pages. No deployment or credentials were copied.',
  );
} else if (action === 'prepare' || action === 'check') {
  const site = checkSite(read(path));
  if (site.id !== id) throw Error('Config filename mismatch');
  const pages = new Set(site.categories.flatMap((c) => Object.keys(c.pages)));
  console.log(
    site.name,
    site.origin,
    '·',
    site.categories.length,
    'slots ·',
    pages.size,
    'pages',
    ...pages,
  );
  if (action === 'prepare') {
    // This generator never writes secrets, a live switch, DNS configuration or a deploy command.
    const cfg = read('./wrangler.jsonc'),
      db = process.env.TEST_DB_ID;
    if (!/^[0-9a-f-]{36}$/.test(db || '') || db === cfg.d1_databases[0].database_id)
      throw Error('Set the UUID of a dedicated test database as TEST_DB_ID');
    cfg.name = 'partners-' + site.id + '-test';
    cfg.vars = { SITE: site, MODE: 'test', PAYMENTS: 'paused' };
    cfg.d1_databases = [{ binding: 'DB', database_name: cfg.name, database_id: db }];
    writeFileSync(new URL('./wrangler.generated.json', import.meta.url), serialize(cfg), {
      mode: 0o600,
      flag: 'wx',
    });
  }
} else throw Error('Use new, check or prepare');
