function AuthRequired({ title, text }) {
  return (
    <div className="auth-required">
      <section className="auth-card">
        <h1>{title}</h1>
        <p className="meta">{text}</p>
        <div className="auth-required-actions">
          <a className="btn btn-primary" href="login.html">
            Увійти
          </a>
          <a className="btn" href="register.html">
            Зареєструватися
          </a>
        </div>
      </section>
    </div>
  );
}

export default AuthRequired;
