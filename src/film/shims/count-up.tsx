// The scene counts the number up itself, frame by frame; the component only writes it.
const CountUp: React.FC<{ value: number; decimals?: number; suffix?: string; className?: string }> = ({ value, decimals = 0, suffix = "", className }) => (
  <span className={className}>
    {Number(value).toFixed(decimals)}
    {suffix}
  </span>
);

export default CountUp;
