import test from 'node:test';
import assert from 'node:assert/strict';
import {trackGain,trackCorrection} from './local-score.mjs';
test('full gain until end fade, exact silence at handoff',()=>{assert.equal(trackGain(0),1);assert.equal(trackGain(33),1);assert.ok(trackGain(33.6)<1);assert.equal(trackGain(34),0);});
test('small drift uses bounded rate, large drift seeks',()=>{assert.equal(trackCorrection(10,9).seek,10);assert.equal(trackCorrection(10,10.1).seek,null);assert.ok(trackCorrection(10,10.1).rate<1);assert.equal(trackCorrection(10,10).rate,1);});