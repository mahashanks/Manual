import React, { useState } from "react";
import BadmintonSession from "./BadmintonSession";
import PlayerList from "./PlayerList";

export default function SessionAndPlayerList() {
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = () => setRefreshKey((k) => k + 1);

  return (
    <main className="max-w-7xl mx-auto mt-10 flex flex-col md:flex-row gap-8">
      <section className="md:w-1/2 w-full bg-white rounded shadow p-6 mb-8 md:mb-0">
        <PlayerList refreshKey={refreshKey} />
      </section>
      <div className="h-8 md:h-0 md:w-8" /> {/* Spacer for vertical (mobile) and horizontal (desktop) gap */}
      <section className="md:w-1/2 w-full bg-white rounded shadow p-6">
        <BadmintonSession onRefresh={handleRefresh} />
      </section>
    </main>
  );
}
