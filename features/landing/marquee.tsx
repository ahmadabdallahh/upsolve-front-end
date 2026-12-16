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
    <div className="marq">
      <div className="mtrack" aria-hidden="true">
        <TickerGroup />
        <TickerGroup />
      </div>
      <ul className="sr-only" aria-label="Tracked topics">
        {topics.map((topic) => (
          <li key={topic}>{topic}</li>
        ))}
      </ul>
    </div>
  );
}
