export default function CoffeeCard({
  coffee,
  rank,
  isLeader,
  leaderCount,
  isPending,
  burstKey,
  onVote,
}) {
  const hasBurst = Boolean(burstKey);

  return (
    <article
      className={`coffee-card ${isLeader ? "coffee-card-leader" : ""}`}
    >
      <div className="card-media">
        <img src={coffee.image} alt={coffee.name} loading="lazy" />
        <div className="card-badges">
          <span className="rank-badge mono">#{rank}</span>
          <span className="id-badge mono">ID #{coffee.id}</span>
        </div>
        {isLeader && (
          <div className="leader-ribbon">
            <span aria-hidden="true">&#9733;</span>{" "}
            {leaderCount > 1 ? "Co-Leader" : "Current Leader"}
          </div>
        )}
      </div>

      <div className="card-body">
        <div className="card-meta">
          <span className="coffee-style">{coffee.style}</span>
        </div>
        <h3 className="coffee-name">{coffee.name}</h3>
        <p className="coffee-notes">{coffee.notes}</p>
      </div>

      <div className="card-footer">
        <div className="vote-counter">
          <span className="vote-label">Total Votes</span>
          <div className="vote-number-row">
            <strong className={`vote-number mono ${hasBurst ? "vote-bump" : ""}`}>
              {coffee.votes}
            </strong>
            {hasBurst && (
              <span key={burstKey} className="plus-one-pop mono">
                +1
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          className={`vote-button ${isLeader ? "vote-button-leader" : ""}`}
          onClick={() => onVote(coffee.id)}
        >
          <span>Vote +1</span>
          {isPending && (
            <span className="vote-pulse" aria-label="Saving vote" />
          )}
        </button>
      </div>
    </article>
  );
}
