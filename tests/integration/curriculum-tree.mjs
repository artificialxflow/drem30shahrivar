import assert from 'node:assert/strict';
import { buildCurriculumTree } from '../../lib/curriculum/buildTree.ts';

const tree = buildCurriculumTree([
  { id: 'g1', type: 'grade', title: 'دهم', gradeKey: '10', parentId: null },
  { id: 's1', type: 'subject', title: 'ریاضی', gradeKey: '10', parentId: 'g1' },
]);

assert.equal(tree.length, 1);
assert.equal(tree[0].children[0].title, 'ریاضی');
console.log('[OK] curriculum-tree integration');
