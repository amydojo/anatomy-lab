import {readFileSync} from 'node:fs';
import {stage} from './stage.mjs';
for(const file of ['vhf-source','marrow-ride','marrow-surface','marrow'])await import('../../../assets/atlas/'+file+'.js');
export const load=s=>stage(async p=>new Uint8Array(readFileSync(new URL('../../../'+p,import.meta.url))).buffer,s)
