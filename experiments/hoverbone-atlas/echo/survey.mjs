import {load} from './node.mjs'
import {writeFileSync} from 'node:fs'
const {part}=await load(10)
writeFileSync(process.argv[2]+'/p',part.positions)
writeFileSync(process.argv[2]+'/i',new Uint32Array(part.indices))
