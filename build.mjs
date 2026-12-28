// Bundle the pinned local engine and generated geometry for use via file://.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Script } from 'node:vm';

const read = name => readFileSync(name, 'utf8');
const html = read('index.html').replace(/<script src="([^"]+)"><\/script>/g, (_, name) => {
  const license = name === 'vendor/three.min.js' ? '/*\n'+read('vendor/THREE-LICENSE')+'*/\n' : '';
  return '<script>\n'+license+read(name).replace(/<\/script/gi,'<\\/script')+'\n</script>';
});
if (/<script src=|<link[^>]+https?:/.test(html)) throw Error('External dependencies remain');
for (const [, source] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(source);
mkdirSync('dist', {recursive:true});
writeFileSync('dist/Afterglow.html', html);
console.log('Built offline game dist/Afterglow.html');
