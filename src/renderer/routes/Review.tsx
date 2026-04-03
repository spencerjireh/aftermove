import type { SavedGameRecord } from '@shared/types/game'
import type { ReviewArtifact } from '@shared/types/review'
import type {
  GameSummary,
  MoveExplanation,
  OpeningExplanation,
  SkillLevel
} from '@shared/types/coach'

type ReviewRouteProps = {
  library: SavedGameRecord[]
  reviewGameId: string
  review: ReviewArtifact | null
  selectedReviewPly: number | null
  skillLevels: SkillLevel[]
  skillLevel: SkillLevel
  isReviewing: boolean
  moveExplanation: MoveExplanation | null
  gameSummary: GameSummary | null
  openingExplanation: OpeningExplanation | null
  followUpQuestion: string
  followUpAnswer: string
  onSetReviewGameId: (value: string) => void
  onSetSelectedReviewPly: (value: number | null) => void
  onSetSkillLevel: (value: SkillLevel) => void
  onSetFollowUpQuestion: (value: string) => void
  onGenerateReview: () => Promise<void>
  onCancelReview: () => Promise<void>
  onExplainMove: () => Promise<void>
  onSummarizeReview: () => Promise<void>
  onAskFollowUp: () => Promise<void>
}

export const ReviewRoute = ({
  library,
  reviewGameId,
  review,
  selectedReviewPly,
  skillLevels,
  skillLevel,
  isReviewing,
  moveExplanation,
  gameSummary,
  openingExplanation,
  followUpQuestion,
  followUpAnswer,
  onSetReviewGameId,
  onSetSelectedReviewPly,
  onSetSkillLevel,
  onSetFollowUpQuestion,
  onGenerateReview,
  onCancelReview,
  onExplainMove,
  onSummarizeReview,
  onAskFollowUp
}: ReviewRouteProps) => (
  <section className="workspace">
    <div className="board-column">
      <section className="panel stack">
        <div className="row-between">
          <h2>Review Pipeline</h2>
          <div className="field-row">
            <select
              className="select"
              value={reviewGameId}
              onChange={(event) => onSetReviewGameId(event.target.value)}
            >
              <option value="">Select game</option>
              {library.map((game) => (
                <option key={game.id} value={game.id}>
                  {game.whiteName ?? 'White'} vs {game.blackName ?? 'Black'}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="primary-button"
              onClick={() => void onGenerateReview()}
              disabled={!reviewGameId || isReviewing}
            >
              {isReviewing ? 'Generating...' : 'Generate review'}
            </button>
            {isReviewing ? (
              <button
                type="button"
                className="secondary-button"
                onClick={() => void onCancelReview()}
              >
                Cancel
              </button>
            ) : null}
          </div>
        </div>
        <div className="turning-points">
          {review?.turningPoints.map((point) => (
            <button
              key={point.ply}
              type="button"
              className="turning-point"
              onClick={() => onSetSelectedReviewPly(point.ply)}
            >
              <strong>{point.category}</strong>
              <span>{point.title}</span>
            </button>
          )) ?? (
            <div className="empty-state">
              Generate a review to populate turning points.
            </div>
          )}
        </div>
      </section>
      <section className="panel stack">
        <h2>Reviewed Moves</h2>
        <div className="review-moves">
          {review?.reviewedMoves.map((move) => (
            <button
              key={move.ply}
              type="button"
              className={
                selectedReviewPly === move.ply
                  ? 'review-move active'
                  : 'review-move'
              }
              onClick={() => onSetSelectedReviewPly(move.ply)}
            >
              <span>
                {move.ply}. {move.san}
              </span>
              <strong>{move.category}</strong>
              <span>{move.swing} cp</span>
            </button>
          )) ?? <div className="empty-state">No review generated yet.</div>}
        </div>
      </section>
    </div>
    <div className="sidebar">
      <section className="panel stack">
        <h2>Coach</h2>
        <div className="field-row">
          {skillLevels.map((level) => (
            <button
              key={level}
              type="button"
              className={skillLevel === level ? 'chip chip-active' : 'chip'}
              onClick={() => onSetSkillLevel(level)}
            >
              {level}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={() => void onExplainMove()}
          disabled={!selectedReviewPly}
        >
          Explain selected move
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => void onSummarizeReview()}
          disabled={!review}
        >
          Summarize game and opening
        </button>
        <textarea
          className="textarea"
          value={followUpQuestion}
          onChange={(event) => onSetFollowUpQuestion(event.target.value)}
          placeholder="Ask a bounded follow-up question"
        />
        <button
          type="button"
          className="secondary-button"
          onClick={() => void onAskFollowUp()}
          disabled={!review || !selectedReviewPly}
        >
          Ask follow-up
        </button>
      </section>
      <section className="panel stack">
        <h2>Move Explanation</h2>
        <p>{moveExplanation?.summary ?? 'No move explanation yet.'}</p>
        <p className="muted">{moveExplanation?.whyItMatters}</p>
        <p className="muted">{moveExplanation?.betterIdea}</p>
        <p className="muted">{moveExplanation?.whatToLearn}</p>
      </section>
      <section className="panel stack">
        <h2>Game Summary</h2>
        <p>{gameSummary?.overallSummary ?? 'No summary yet.'}</p>
        <div className="stack compact">
          {gameSummary?.keyLessons.map((lesson) => (
            <div key={lesson} className="note">
              {lesson}
            </div>
          )) ?? null}
          {openingExplanation?.ideas.map((idea) => (
            <div key={idea} className="note">
              {idea}
            </div>
          )) ?? null}
          {followUpAnswer ? <div className="note">{followUpAnswer}</div> : null}
        </div>
      </section>
    </div>
  </section>
)
