import React from "react";

interface StageProps {
  id: string;
  heightVh: number;
  back?: React.ReactNode;
  front?: React.ReactNode;
  className?: string;
}

export function Stage({ id, heightVh, back, front, className = "" }: StageProps) {
  return (
    <section
      data-stage={id}
      id={id}
      className={`stage-section ${className}`}
      style={{ height: `${heightVh}vh` }}
    >
      <div className="stage-back">{back}</div>
      <div className="stage-front">{front}</div>
    </section>
  );
}
