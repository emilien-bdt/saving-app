const WIDTH = 240;

/** Small line of an instrument (no axis): the last values of a balance. */
export function Sparkline({ values, height = 24, color }: { values: readonly number[]; height?: number; color: string }) {
  if (values.length < 2) return <div style={{ height }} aria-hidden />;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const x = (index: number) => 2 + (index * (WIDTH - 4)) / (values.length - 1);
  const y = (value: number) => (max === min ? height / 2 : height - 3 - ((value - min) / (max - min)) * (height - 6));
  const last = values.length - 1;
  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} preserveAspectRatio="none" className="block w-full" style={{ height }} aria-hidden>
      <polyline
        points={values.map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(" ")}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
      <circle cx={x(last)} cy={y(values[last] ?? 0)} r="2.5" fill={color} />
    </svg>
  );
}
