import { it, expect } from 'vitest';
import { analysisNotice, classificationShares, requestMessage, sessionOutcome } from '../../frontend/src/services/outcomes.js';

const classes = Array.from({length:6}, (_,key) => ({key}));
it('distributes tenths deterministically without distorting the six equal raw counts', () => {
  const rows = classificationShares(classes, [2,2,2,2,2,2]);
  expect(rows.map(row => row.value)).toEqual([2,2,2,2,2,2]);
  expect(rows.map(row => row.pct)).toEqual(['16.7','16.7','16.7','16.7','16.6','16.6']);
  expect(rows.reduce((sum,row) => sum + row.units,0)).toBe(1000);
});

it('handles empty and sparse distributions', () => {
  expect(classificationShares(classes, {})).toEqual([]);
  expect(classificationShares(classes, [1,0,2]).map(row => row.pct))
    .toEqual(['33.3','0.0','66.7','0.0','0.0','0.0']);
});

it.each([{}, {response:{status:503}}, {response:{status:500}}])('keeps retryable verification separate from logout %#', error => {
  expect(sessionOutcome('current','current',error)).toBe('retry');
});

it('ignores late successes and unauthorized responses after a session change', () => {
  const unauthorized = {response:{status:401}};
  expect(sessionOutcome('previous','current',unauthorized)).toBe('ignore');
  expect(sessionOutcome('previous',null)).toBe('ignore');
  expect(sessionOutcome('current','current',unauthorized)).toBe('logout');
  expect(sessionOutcome('current','current')).toBe('verified');
});

it('renders partial completion as an error without copying backend diagnostics', () => {
  expect(analysisNotice({analyzedCount:3,failedCount:1})).toEqual([expect.stringContaining('3 analyzed, 1 failed'),'error']);
  expect(analysisNotice({analyzedCount:4,failedCount:0})[1]).toBe('success');
  expect(requestMessage({response:{status:500,data:{message:'private diagnostic'}}},'Save failed.')).not.toContain('private');
});
