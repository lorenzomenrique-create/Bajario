import test from 'node:test';
import assert from 'node:assert/strict';
import { angularDistance, coordinate, decimal, direction, inDirectionRange, magnitude } from '../src/utils/validation';
import { localDate } from '../src/utils/dates';
test('Spanish decimal values and unknown data',()=>{
  assert.equal(decimal('1,7','Altura'),1.7); assert.equal(decimal('  ','Altura'),null);
  assert.equal(magnitude('0','Altura'),0); assert.throws(()=>decimal('12abc','Altura'));
  assert.throws(()=>decimal('Infinity','Altura')); assert.throws(()=>decimal('1,2,3','Altura'));
});
test('coordinates validate boundaries and require both axes',()=>{
  assert.equal(coordinate('-90','latitude'),-90); assert.equal(coordinate('180','longitude'),180);
  assert.throws(()=>coordinate('90,1','latitude')); assert.throws(()=>coordinate('-181','longitude'));
  assert.throws(()=>coordinate('','latitude'));
});
test('unknown magnitudes are null; negative values and zero periods rejected',()=>{
  assert.equal(magnitude('','Periodo',true),null); assert.throws(()=>magnitude('0','Periodo',true));
  assert.throws(()=>magnitude('-0,1','Altura')); assert.equal(magnitude('14','Periodo',true),14);
});
test('circular directions preserve the north crossing',()=>{
  assert.equal(direction('360'),0); assert.equal(direction(''),null); assert.throws(()=>direction('361'));
  assert.equal(angularDistance(359,1),2); assert.equal(angularDistance(1,359),2);
  assert.equal(inDirectionRange(0,350,10),true); assert.equal(inDirectionRange(180,350,10),false);
});
test('Canary daylight saving is respected',()=>{
  assert.match(localDate('2026-01-15T12:00:00.000Z'),/12:00/);
  assert.match(localDate('2026-07-15T12:00:00.000Z'),/13:00/);
});
