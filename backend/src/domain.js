export function calculateReadiness(assessmentValue, interviewValue) {
  const assessmentScore = assessmentValue == null ? null : Number(assessmentValue);
  const interviewScore = interviewValue == null ? null : Number(interviewValue);
  if (assessmentScore == null && interviewScore == null) {
    return {
      assessmentScore: null,
      interviewScore: null,
      readinessScore: null,
      readinessStatus: 'INCOMPLETE',
    };
  }

  const readinessScore = Math.round(
    (assessmentScore ?? 0) * 0.7 + (interviewScore ?? 0) * 0.3
  );
  return {
    assessmentScore,
    interviewScore,
    readinessScore,
    readinessStatus: assessmentScore == null || interviewScore == null
      ? 'INCOMPLETE'
      : readinessScore >= 75
        ? 'READY'
        : readinessScore >= 60
          ? 'NEEDS_IMPROVEMENT'
          : 'INCOMPLETE',
  };
}

export function calculateAssessmentScore(questions, answers) {
  const answerMap = new Map(answers.map((answer) => [
    String(answer.questionId),
    Array.isArray(answer.selectedOptions) ? answer.selectedOptions.map(String).sort() : [],
  ]));
  let correctAnswers = 0;
  let totalQuestions = 0;

  for (const question of questions) {
    if (!Array.isArray(question.correctOptions)) continue;
    totalQuestions += 1;
    const expected = question.correctOptions.map(String).sort();
    const selected = answerMap.get(String(question.id)) || [];
    if (expected.length === selected.length
      && expected.every((value, index) => value === selected[index])) {
      correctAnswers += 1;
    }
  }

  return {
    correctAnswers,
    totalQuestions,
    scorePercent: totalQuestions
      ? Math.round((correctAnswers / totalQuestions) * 10000) / 100
      : null,
  };
}
