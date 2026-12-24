const Link: React.FC<React.AnchorHTMLAttributes<HTMLAnchorElement> & { prefetch?: boolean }> = (props) => {
  const { children, ...rest } = Object.fromEntries(Object.entries(props).filter(([name]) => name !== "prefetch")) as typeof props;
  return <a {...rest}>{children}</a>;
};

export default Link;
