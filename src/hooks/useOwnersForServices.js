import { useState, useEffect, useRef } from "react";
import { batchGetUsers } from "../utils/userCache";

/**
 * useOwnersForServices
 *
 * Given a list of services, extracts unique userIds and batch-fetches
 * their public data in a single round. Returns a Map<userId, ownerData>.
 *
 * This replaces the N+1 pattern where each ServiceCard fetched its own
 * owner data individually, causing 12+ parallel Firestore reads per page.
 */
const useOwnersForServices = (services) => {
  const [ownersMap, setOwnersMap] = useState({});
  const prevIdsRef = useRef("");

  useEffect(() => {
    if (!services || services.length === 0) return;

    // Deduplicate userIds
    const userIds = [...new Set(services.map((s) => s.userId).filter(Boolean))];

    // Skip if the set of IDs hasn't changed (avoids redundant fetches on re-render)
    const idsKey = userIds.sort().join(",");
    if (idsKey === prevIdsRef.current) return;
    prevIdsRef.current = idsKey;

    let cancelled = false;

    batchGetUsers(userIds).then((map) => {
      if (!cancelled) {
        setOwnersMap((prev) => ({ ...prev, ...map }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [services]);

  return ownersMap;
};

export default useOwnersForServices;
