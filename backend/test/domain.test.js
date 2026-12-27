import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAssessmentScore, calculateReadiness } from '../src/domain.js';

test('assessment scoring requires an exact match and handles multiple selections', () => {
  const questions = [
    { id: 'one', correctOptions: ['a'] },
    { id: 'two', correctOptions: ['b', 'c'] },
  ];
  const result = calculateAssessmentScore(questions, [
    { questionId: 'one', selectedOptions: ['a'] },
    { questionId: 'two', selectedOptions: ['c', 'b'] },
  ]);
  assert.deepEqual(result, { correctAnswers: 2, totalQuestions: 2, scorePercent: 100 });

  const partial = calculateAssessmentScore(questions, [
    { questionId: 'one', selectedOptions: ['a', 'b'] },
    { questionId: 'two', selectedOptions: ['b'] },
  ]);
  assert.equal(partial.correctAnswers, 0);
  assert.equal(partial.scorePercent, 0);
});

test('readiness stays incomplete until both backend scores exist', () => {
  assert.equal(calculateReadiness(100, null).readinessStatus, 'INCOMPLETE');
  assert.equal(calculateReadiness(null, null).readinessScore, null);
});

test('readiness applies the 70/30 score and status thresholds', () => {
  assert.deepEqual(calculateReadiness(80, 60), {
    assessmentScore: 80,
    interviewScore: 60,
    readinessScore: 74,
    readinessStatus: 'NEEDS_IMPROVEMENT',
  });
  assert.equal(calculateReadiness(100, 100).readinessStatus, 'READY');
});
