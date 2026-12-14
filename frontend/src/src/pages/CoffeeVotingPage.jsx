import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import HeaderStats from "../components/HeaderStats.jsx";
import Leaderboard from "../components/Leaderboard.jsx";
import CoffeeGrid from "../components/CoffeeGrid.jsx";
import {
  fetchCoffees,
  sortByVotes,
  voteForCoffee,
} from "../services/coffeeApi.js";

export default function CoffeeVotingPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingCounts, setPendingCounts] = useState({});
  const [burstIds, setBurstIds] = useState({});
  const burstTimersRef = useRef({});

  const loadItems = useCallback(async () => {
    try {
      setError("");
      const data = await fetchCoffees();
      setItems(data);
    } catch (err) {
      setError(err.message || "Could not connect to the coffee voting server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadItems();
    return () => {
      Object.values(burstTimersRef.current).forEach(clearTimeout);
    };
  }, [loadItems]);

  const triggerBurst = useCallback((id) => {
    setBurstIds((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
    if (burstTimersRef.current[id]) {
      clearTimeout(burstTimersRef.current[id]);
    }
    burstTimersRef.current[id] = setTimeout(() => {
      setBurstIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, 650);
  }, []);

  const handleVote = useCallback(
    async (id) => {
      setError("");
      setPendingCounts((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));

      try {
        const updatedItem = await voteForCoffee(id);

        // Update exclusively from the server response, preserving monotonicity
        // across concurrent rapid clicks if responses return slightly out of order.
        setItems((prev) => {
          const next = prev.map((item) =>
            item.id === updatedItem.id
              ? {
                  ...item,
                  ...updatedItem,
                  votes: Math.max(item.votes, updatedItem.votes),
                }
              : item
          );
          return sortByVotes(next);
        });

        triggerBurst(id);
      } catch (err) {
        setError(err.message || "Unable to record your vote. Please try again.");
      } finally {
        setPendingCounts((prev) => {
          const current = (prev[id] || 1) - 1;
          const next = { ...prev };
          if (current <= 0) {
            delete next[id];
          } else {
            next[id] = current;
          }
          return next;
        });
      }
    },
    [triggerBurst]
  );

  const totalVotes = useMemo(
    () => items.reduce((sum, item) => sum + item.votes, 0),
    [items]
  );

  const topVotes = useMemo(
    () => (items.length > 0 ? Math.max(...items.map((item) => item.votes)) : 0),
    [items]
  );

  const leaderCount = useMemo(
    () =>
      topVotes > 0 ? items.filter((item) => item.votes === topVotes).length : 0,
    [items, topVotes]
  );

  const leaderSummary = useMemo(() => {
    if (topVotes === 0 || items.length === 0) {
      return "Cast the first vote";
    }
    const leaders = items.filter((item) => item.votes === topVotes);
    if (leaders.length === 1) {
      return `${leaders[0].name} (${topVotes})`;
    }
    return `Tied: ${leaders.map((l) => l.name).join(" & ")} (${topVotes})`;
  }, [items, topVotes]);

  return (
    <div className="page-shell">
      <HeaderStats
        totalVotes={totalVotes}
        varietiesCount={items.length}
        leaderSummary={leaderSummary}
        onSync={loadItems}
      />

      {error && (
        <div className="error-banner" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="error-dismiss"
            onClick={() => setError("")}
            aria-label="Dismiss error"
          >
            &times;
          </button>
        </div>
      )}

      <main className="main-content">
        {loading ? (
          <div className="loading-state">Brewing menu and loading votes...</div>
        ) : (
          <>
            <Leaderboard
              items={items}
              totalVotes={totalVotes}
              topVotes={topVotes}
              leaderCount={leaderCount}
            />
            <CoffeeGrid
              items={items}
              topVotes={topVotes}
              leaderCount={leaderCount}
              pendingCounts={pendingCounts}
              burstIds={burstIds}
              onVote={handleVote}
            />
          </>
        )}
      </main>
    </div>
  );
}
