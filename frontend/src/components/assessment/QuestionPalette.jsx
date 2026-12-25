import { Card } from '../common';
import './assessment.css';

export function QuestionPalette({
  questions = [],
  currentIndex = 0,
  answers = {},
  reviewFlags = {},
  onSelect,
}) {
  return (
    <Card title="Question Navigator" subtitle="Select a question to jump">
      <div className="palette-grid" role="navigation" aria-label="Question navigator">
        {questions.map((q, index) => {
          const val = answers[q.id];
          const isAnswered = Array.isArray(val) ? val.length > 0 : Boolean(val);
          const isReview = Boolean(reviewFlags[q.id]);
          const isCurrent = index === currentIndex;

          const classes = [
            'palette-btn',
            isAnswered ? 'palette-btn--answered' : '',
            isReview ? 'palette-btn--review' : '',
            isCurrent ? 'palette-btn--current' : '',
          ]
            .filter(Boolean)
            .join(' ');

          const statusText = [
            isCurrent ? 'current' : '',
            isReview ? 'marked for review' : '',
            isAnswered ? 'answered' : 'unanswered',
          ]
            .filter(Boolean)
            .join(', ');

          return (
            <button
              key={q.id}
              type="button"
              className={classes}
              aria-label={`Question ${index + 1}, ${statusText}`}
              aria-current={isCurrent ? 'step' : undefined}
              onClick={() => onSelect(index)}
            >
              {index + 1}
            </button>
          );
        })}
      </div>

      <div className="palette-legend">
        <div className="palette-legend-item">
          <span className="palette-dot palette-dot--answered" aria-hidden="true" />
          <span>Answered</span>
        </div>
        <div className="palette-legend-item">
          <span className="palette-dot palette-dot--review" aria-hidden="true" />
          <span>Marked for review</span>
        </div>
        <div className="palette-legend-item">
          <span className="palette-dot" aria-hidden="true" />
          <span>Not answered</span>
        </div>
      </div>
    </Card>
  );
}
