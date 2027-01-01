import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const name = 'GrandCyclissimo.html';
const game = await readFile('dist/' + name);
const checksum = createHash('sha256').update(game).digest('hex');
await writeFile('dist/SHA256SUMS', checksum + '  ' + name + '\n');
console.log('Packaged', name, checksum);
