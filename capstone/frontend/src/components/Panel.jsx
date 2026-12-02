export default function Panel({ children, className = '', ...rest }) {
  return (
    <section className={`bento-panel overflow-hidden ${className}`} {...rest}>
      {children}
    </section>
  );
}
