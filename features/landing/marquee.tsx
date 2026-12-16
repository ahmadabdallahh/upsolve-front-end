import { Fragment } from "react";

const topics = [
  "Dynamic programming",
  "Graphs",
  "Greedy",
  "Geometry",
  "Strings",
  "Number theory",
  "Flows",
  "Segment trees",
];

function TickerGroup() {
  return (
    <span>
      {topics.map((topic) => (
        <Fragment key={topic}>
          {topic} <i />
        </Fragment>
      ))}
    </span>
  );
}

export function Marquee() {
  return (
    <div className="marq" aria-label="Tracked topics">
      <div className="mtrack" aria-hidden="true">
        <TickerGroup />
        <TickerGroup />
      </div>
    </div>
  );
}
