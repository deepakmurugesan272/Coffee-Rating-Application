export default function HeaderStats({
  totalVotes,
  varietiesCount,
  leaderSummary,
  onSync,
}) {
  return (
    <header className="hero">
      <div className="hero-top">
        <span className="eyebrow">Roastery House Poll &bull; Live SQLite Tally</span>
        <button
          type="button"
          className="refresh-btn"
          onClick={onSync}
          title="Sync standings from server"
        >
          Sync Standings
        </button>
      </div>

      <div className="hero-main">
        <div>
          <h1>Coffee Rating &amp; Leaderboard</h1>
          <p className="hero-subtitle">
            Vote for your favourite roast below. Every click saves directly to
            SQLite and updates the live standings immediately.
          </p>
        </div>

        <div className="stats-strip" aria-label="Poll summary">
          <div className="stat-pill">
            <span className="stat-label">Total Votes</span>
            <strong className="stat-value mono">{totalVotes}</strong>
          </div>
          <div className="stat-pill">
            <span className="stat-label">Varieties</span>
            <strong className="stat-value mono">{varietiesCount}</strong>
          </div>
          <div className="stat-pill stat-pill-leader">
            <span className="stat-label">Current Leader</span>
            <strong className="stat-value">{leaderSummary}</strong>
          </div>
        </div>
      </div>
    </header>
  );
}
