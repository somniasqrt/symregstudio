function Loader({ text }) {
  return (
    <div className="loader" role="status">
      <span className="spinner" aria-hidden="true"></span>
      {text}
    </div>
  );
}

export default Loader;
