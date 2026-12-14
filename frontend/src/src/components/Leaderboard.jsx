export default function Leaderboard({ items, totalVotes, topVotes, leaderCount }) {
  return (
    <section className="leaderboard-panel" aria-label="Live Leaderboard">
      <div className="section-header">
        <h2>Live Standings</h2>
        <span className="section-hint">
          Sorted by highest vote count &bull; Updates on every vote
        </span>
      </div>

      <ol className="leaderboard-list">
        {items.map((coffee, index) => {
          const isLeader = topVotes > 0 && coffee.votes === topVotes;
          const share =
            totalVotes > 0 ? Math.round((coffee.votes / totalVotes) * 100) : 0;

          return (
            <li
              key={coffee.id}
              className={`leaderboard-row ${
                isLeader ? "leaderboard-row-leader" : ""
              }`}
            >
              <span className="lb-rank mono">#{index + 1}</span>
              <div className="lb-name-group">
                <span className="lb-name">{coffee.name}</span>
                {isLeader && (
                  <span className="leader-chip">
                    {leaderCount > 1 ? "Tied Leader" : "Leader"}
                  </span>
                )}
              </div>
              <div className="lb-bar-wrap" aria-hidden="true">
                <div className="lb-bar-fill" style={{ width: `${share}%` }} />
              </div>
              <span className="lb-votes mono">
                {coffee.votes} {coffee.votes === 1 ? "vote" : "votes"}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
