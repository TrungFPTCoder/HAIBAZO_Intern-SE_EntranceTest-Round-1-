import "../assets/Dot.css";
export default function Dot({ dot, onClick, isGameOver }) {
  const { num, x, y, size, state } = dot;
  return (
    <div
      className={`dot dot--${state} ${isGameOver ? "dot--paused" : ""}`}
      style={{
        left: x,
        top: y,
        width: size,
        height: size,
        fontSize: Math.max(9, size * 0.38),
      }}
      onClick={onClick}
    >
      <span className="dot-num">{num}</span>
      {state === "clicked" && dot.remainingTime !== undefined && (
        <span className="dot-time">{dot.remainingTime.toFixed(1)}s</span>
      )}
    </div>
  );
}
