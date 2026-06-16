const Spinner = ({ size = 28 }) => (
  <div
    className="animate-spin rounded-full border-2 border-border border-t-neon-purple"
    style={{ width: size, height: size }}
  />
);

export default Spinner;
