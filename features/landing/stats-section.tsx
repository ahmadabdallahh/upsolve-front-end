const stats = [
  { index: "S.01", value: "1,284,930", target: 1284930, plain: false, label: "Problems solved" },
  { index: "S.02", value: "84,317", target: 84317, plain: false, label: "Active competitors" },
  { index: "S.03", value: "312,608", target: 312608, plain: false, label: "Training sessions" },
  { index: "S.04", value: "148", target: 148, plain: true, label: "Topics tracked" },
];

export function StatsSection() {
  return (
    <div className="stats">
      <div className="wrap stats-in">
        {stats.map((stat) => (
          <div className="stat" key={stat.index}>
            <span className="sidx">{stat.index}</span>
            <strong data-count={stat.target} data-plain={stat.plain ? "1" : undefined}>
              {stat.value}
            </strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </div>
      <p className="wrap snote">Illustrative sample data shown for design preview.</p>
    </div>
  );
}
