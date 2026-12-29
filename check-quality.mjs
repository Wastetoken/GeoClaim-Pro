import {Governor} from './quality.ts';
import assert from 'node:assert/strict';
const g=new Governor(2);
for(const [time,p,expected] of [[0,55,2],[1500,16,2],[3000,38,2],[4500,37,1],[6000,50,1],[9000,36,1],[10500,36,0],[15000,15,0],[16500,15,0],[18000,14,0],[19500,13,0],[21000,14,1]])assert.equal(g.sample(p,time),expected);
console.log('Adaptive tier checks passed');
