export default function PlatformPager({ data, page, setPage, fallbackTotal }) {
  const current = data.page || page;
  const limit = data.limit || 50;
  const total = data.total || 0;

  return (
    <p className="platform-shell__lede">
      Stranica {current} · ukupno {data.total || fallbackTotal}
      {' '}
      <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Prethodna</button>
      {' '}
      <button
        type="button"
        disabled={current * limit >= total}
        onClick={() => setPage((value) => value + 1)}
      >
        Sljedeća
      </button>
    </p>
  );
}
