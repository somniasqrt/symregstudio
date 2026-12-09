async function postJson(url, body) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error((await response.text()) || "Сервер повернув помилку " + response.status);
  }
  return response.json();
}

function isEmailValid(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showError(input, errorElement, text) {
  errorElement.textContent = text;
  errorElement.classList.remove("is-ok");
  if (text === "") {
    input.setAttribute("aria-invalid", "false");
  } else {
    input.setAttribute("aria-invalid", "true");
  }
}

function showMessage(element, text, success) {
  element.textContent = text;
  if (success) {
    element.classList.add("is-ok");
  } else {
    element.classList.remove("is-ok");
  }
}

function checkEmail(input, errorElement) {
  const email = input.value.trim();
  if (email === "") {
    showError(input, errorElement, "Вкажіть пошту");
    return false;
  }
  if (!isEmailValid(email)) {
    showError(input, errorElement, "Невірний формат пошти");
    return false;
  }
  showError(input, errorElement, "");
  return true;
}

function checkPassword(input, errorElement) {
  if (input.value.length < 8) {
    showError(input, errorElement, "Пароль має містити щонайменше 8 символів");
    return false;
  }
  showError(input, errorElement, "");
  return true;
}

const loginForm = document.getElementById("login-form");

if (loginForm) {
  const email = document.getElementById("login-email");
  const emailError = document.getElementById("login-email-error");
  const password = document.getElementById("login-password");
  const passwordError = document.getElementById("login-password-error");
  const message = document.getElementById("login-error");

  email.addEventListener("blur", function () {
    checkEmail(email, emailError);
  });

  password.addEventListener("blur", function () {
    checkPassword(password, passwordError);
  });

  const remember = loginForm.querySelector("input[name='remember']");

  loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const emailOk = checkEmail(email, emailError);
    const passwordOk = checkPassword(password, passwordError);
    if (!emailOk || !passwordOk) {
      showMessage(message, "Виправте помилки у формі", false);
      return;
    }

    try {
      const user = await postJson("/api/login", {
        email: email.value.trim(),
        password: password.value,
        remember: remember.checked,
      });
      showMessage(message, "Вхід виконано, " + user.name + ". Переходимо до робочого простору...", true);
      setTimeout(function () {
        window.location.href = "workspace.html";
      }, 1200);
    } catch (error) {
      showMessage(message, error.message, false);
      password.value = "";
    }
  });
}

const registerForm = document.getElementById("register-form");

if (registerForm) {
  const name = document.getElementById("reg-name");
  const email = document.getElementById("reg-email");
  const emailError = document.getElementById("reg-email-error");
  const password = document.getElementById("reg-password");
  const passwordError = document.getElementById("reg-password-error");
  const password2 = document.getElementById("reg-password2");
  const password2Error = document.getElementById("reg-password2-error");
  const terms = registerForm.querySelector("input[name='terms']");
  const message = document.getElementById("register-msg");

  function checkPasswordsMatch() {
    if (password2.value !== password.value) {
      showError(password2, password2Error, "Паролі не збігаються");
      return false;
    }
    showError(password2, password2Error, "");
    return true;
  }

  email.addEventListener("blur", function () {
    checkEmail(email, emailError);
  });

  password.addEventListener("blur", function () {
    checkPassword(password, passwordError);
  });

  password2.addEventListener("input", checkPasswordsMatch);

  registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const emailOk = checkEmail(email, emailError);
    const passwordOk = checkPassword(password, passwordError);
    const matchOk = checkPasswordsMatch();
    if (!emailOk || !passwordOk || !matchOk) {
      showMessage(message, "Виправте помилки у формі", false);
      return;
    }

    if (!terms.checked) {
      showMessage(message, "Потрібно погодитись з умовами використання", false);
      return;
    }

    try {
      const user = await postJson("/api/register", {
        name: name.value.trim(),
        email: email.value.trim(),
        password: password.value,
      });
      showMessage(message, "Дякуємо, " + user.name + "! Акаунт створено, ви увійшли.", true);
      registerForm.reset();
      setTimeout(function () {
        window.location.href = "index.html";
      }, 1500);
    } catch (error) {
      showMessage(message, error.message, false);
    }
  });
}
