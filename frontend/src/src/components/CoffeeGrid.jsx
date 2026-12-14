import CoffeeCard from "./CoffeeCard.jsx";

export default function CoffeeGrid({
  items,
  topVotes,
  leaderCount,
  pendingCounts,
  burstIds,
  onVote,
}) {
  return (
    <section aria-label="Coffee Varieties">
      <div className="section-header">
        <h2>House Coffee Menu</h2>
        <span className="section-hint">
          Rapid clicks supported &mdash; every vote is counted
        </span>
      </div>

      <div className="coffee-grid">
        {items.map((coffee, index) => (
          <CoffeeCard
            key={coffee.id}
            coffee={coffee}
            rank={index + 1}
            isLeader={topVotes > 0 && coffee.votes === topVotes}
            leaderCount={leaderCount}
            isPending={Boolean(pendingCounts[coffee.id])}
            burstKey={burstIds[coffee.id]}
            onVote={onVote}
          />
        ))}
      </div>
    </section>
  );
}
