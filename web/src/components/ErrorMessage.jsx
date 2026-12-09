function ErrorMessage({ text }) {
  return (
    <p className="error-msg" role="alert">
      {text}
    </p>
  );
}

export default ErrorMessage;
