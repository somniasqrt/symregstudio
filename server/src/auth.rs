use std::sync::Mutex;

use argon2::Argon2;
use argon2::password_hash::phc::PasswordHash;
use argon2::password_hash::{PasswordHasher, PasswordVerifier};
use axum::Json;
use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum_extra::extract::cookie::{Cookie, CookieJar, SameSite};
use chrono::{Local, Timelike};
use rusqlite::{Connection, OptionalExtension, params};
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;

use crate::{ApiError, Shared};

const SESSION_COOKIE: &str = "session";
const REMEMBER_DAYS: i64 = 30;
const SESSION_HOURS: i64 = 12;

pub fn open_db(path: &str) -> Mutex<Connection> {
    let conn = Connection::open(path).expect("open database");
    conn.execute_batch(
        "PRAGMA foreign_keys = ON;
         CREATE TABLE IF NOT EXISTS users (
             id INTEGER PRIMARY KEY,
             name TEXT NOT NULL,
             email TEXT NOT NULL UNIQUE,
             password_hash TEXT NOT NULL,
             is_admin INTEGER NOT NULL DEFAULT 0,
             created_at INTEGER NOT NULL
         );
         CREATE TABLE IF NOT EXISTS sessions (
             token TEXT PRIMARY KEY,
             user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
             expires_at INTEGER NOT NULL
         );
         CREATE TABLE IF NOT EXISTS saved_runs (
             id INTEGER PRIMARY KEY,
             user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
             dataset TEXT NOT NULL,
             latex TEXT NOT NULL,
             fitness REAL NOT NULL,
             complexity INTEGER NOT NULL,
             generations INTEGER NOT NULL,
             models INTEGER NOT NULL,
             snapshot TEXT NOT NULL,
             created_at INTEGER NOT NULL
         );",
    )
    .expect("create schema");

    let has_admin: bool = conn
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM users WHERE is_admin = 1)",
            [],
            |r| r.get(0),
        )
        .expect("check admin");
    if !has_admin {
        conn.execute(
            "INSERT INTO users (name, email, password_hash, is_admin, created_at) VALUES (?1, ?2, ?3, 1, ?4)",
            params!["Адміністратор", "admin@symreg.studio", hash_password("symreg2026"), now()],
        )
        .expect("seed admin");
    }
    Mutex::new(conn)
}

fn now() -> i64 {
    chrono::Utc::now().timestamp()
}

fn hash_password(password: &str) -> String {
    Argon2::default()
        .hash_password(password.as_bytes())
        .expect("hash password")
        .to_string()
}

fn verify_password(password: &str, hash: &str) -> bool {
    PasswordHash::new(hash)
        .map(|parsed| {
            Argon2::default()
                .verify_password(password.as_bytes(), &parsed)
                .is_ok()
        })
        .unwrap_or(false)
}

#[derive(Serialize, Clone, ToSchema)]
pub struct User {
    pub id: i64,
    name: String,
    email: String,
    is_admin: bool,
}

pub fn current_user(state: &Shared, jar: &CookieJar) -> Option<User> {
    let token = jar.get(SESSION_COOKIE)?.value().to_string();
    let db = state.db.lock().unwrap();
    db.query_row(
        "SELECT u.id, u.name, u.email, u.is_admin FROM sessions s JOIN users u ON u.id = s.user_id
         WHERE s.token = ?1 AND s.expires_at > ?2",
        params![token, now()],
        |r| {
            Ok(User {
                id: r.get(0)?,
                name: r.get(1)?,
                email: r.get(2)?,
                is_admin: r.get(3)?,
            })
        },
    )
    .optional()
    .unwrap_or(None)
}

pub fn require_user(state: &Shared, jar: &CookieJar) -> Result<User, ApiError> {
    current_user(state, jar).ok_or((StatusCode::UNAUTHORIZED, "Потрібно увійти".into()))
}

fn require_admin(state: &Shared, jar: &CookieJar) -> Result<User, ApiError> {
    let user = require_user(state, jar)?;
    if user.is_admin {
        Ok(user)
    } else {
        Err((StatusCode::FORBIDDEN, "Лише для адміністратора".into()))
    }
}

fn start_session(state: &Shared, jar: CookieJar, user_id: i64, remember: bool) -> CookieJar {
    let token = uuid::Uuid::new_v4().to_string();
    let lifetime = if remember {
        chrono::Duration::days(REMEMBER_DAYS)
    } else {
        chrono::Duration::hours(SESSION_HOURS)
    };
    state
        .db
        .lock()
        .unwrap()
        .execute(
            "INSERT INTO sessions (token, user_id, expires_at) VALUES (?1, ?2, ?3)",
            params![token, user_id, now() + lifetime.num_seconds()],
        )
        .expect("insert session");

    let mut cookie = Cookie::build((SESSION_COOKIE, token))
        .path("/")
        .http_only(true)
        .same_site(SameSite::Lax);
    if remember {
        cookie = cookie.max_age(time_from(lifetime));
    }
    jar.add(cookie)
}

fn time_from(d: chrono::Duration) -> time::Duration {
    time::Duration::seconds(d.num_seconds())
}

fn user_by_id(state: &Shared, id: i64) -> User {
    state
        .db
        .lock()
        .unwrap()
        .query_row(
            "SELECT id, name, email, is_admin FROM users WHERE id = ?1",
            params![id],
            |r| {
                Ok(User {
                    id: r.get(0)?,
                    name: r.get(1)?,
                    email: r.get(2)?,
                    is_admin: r.get(3)?,
                })
            },
        )
        .expect("user exists")
}

#[derive(Deserialize, ToSchema)]
pub struct RegisterRequest {
    name: String,
    email: String,
    password: String,
}

#[utoipa::path(
    post,
    path = "/api/register",
    tag = "auth",
    request_body = RegisterRequest,
    responses(
        (status = 200, description = "Акаунт створено, сесію встановлено в cookie", body = User),
        (status = 400, description = "Некоректні дані", body = String),
        (status = 409, description = "Пошта вже зайнята", body = String)
    )
)]
pub async fn register(
    State(state): State<Shared>,
    jar: CookieJar,
    Json(req): Json<RegisterRequest>,
) -> Result<(CookieJar, Json<User>), ApiError> {
    let bad = |msg: &str| (StatusCode::BAD_REQUEST, msg.to_string());
    let name = req.name.trim();
    let email = req.email.trim().to_lowercase();
    if name.is_empty() {
        return Err(bad("Вкажіть ім'я"));
    }
    if !email.contains('@') {
        return Err(bad("Невірний формат пошти"));
    }
    if req.password.chars().count() < 8 {
        return Err(bad("Пароль має містити щонайменше 8 символів"));
    }

    let inserted = state.db.lock().unwrap().execute(
        "INSERT INTO users (name, email, password_hash, is_admin, created_at) VALUES (?1, ?2, ?3, 0, ?4)",
        params![name, email, hash_password(&req.password), now()],
    );
    if inserted.is_err() {
        return Err((
            StatusCode::CONFLICT,
            "Користувач з такою поштою вже існує".into(),
        ));
    }
    let id = state.db.lock().unwrap().last_insert_rowid();
    let jar = start_session(&state, jar, id, false);
    Ok((jar, Json(user_by_id(&state, id))))
}

#[derive(Deserialize, ToSchema)]
pub struct LoginRequest {
    email: String,
    password: String,
    #[serde(default)]
    remember: bool,
}

#[utoipa::path(
    post,
    path = "/api/login",
    tag = "auth",
    request_body = LoginRequest,
    responses(
        (status = 200, description = "Вхід виконано, сесію встановлено в cookie", body = User),
        (status = 401, description = "Невірна пошта або пароль", body = String)
    )
)]
pub async fn login(
    State(state): State<Shared>,
    jar: CookieJar,
    Json(req): Json<LoginRequest>,
) -> Result<(CookieJar, Json<User>), ApiError> {
    let email = req.email.trim().to_lowercase();
    let found: Option<(i64, String)> = state
        .db
        .lock()
        .unwrap()
        .query_row(
            "SELECT id, password_hash FROM users WHERE email = ?1",
            params![email],
            |r| Ok((r.get(0)?, r.get(1)?)),
        )
        .optional()
        .unwrap_or(None);

    match found {
        Some((id, hash)) if verify_password(&req.password, &hash) => {
            let jar = start_session(&state, jar, id, req.remember);
            Ok((jar, Json(user_by_id(&state, id))))
        }
        _ => Err((StatusCode::UNAUTHORIZED, "Невірна пошта або пароль".into())),
    }
}

#[utoipa::path(
    post,
    path = "/api/logout",
    tag = "auth",
    responses((status = 204, description = "Сесію завершено"))
)]
pub async fn logout(State(state): State<Shared>, jar: CookieJar) -> (CookieJar, StatusCode) {
    if let Some(cookie) = jar.get(SESSION_COOKIE) {
        let _ = state.db.lock().unwrap().execute(
            "DELETE FROM sessions WHERE token = ?1",
            params![cookie.value()],
        );
    }
    (
        jar.remove(Cookie::build(SESSION_COOKIE).path("/")),
        StatusCode::NO_CONTENT,
    )
}

#[utoipa::path(
    get,
    path = "/api/me",
    tag = "auth",
    responses(
        (status = 200, description = "Поточний користувач", body = User),
        (status = 401, description = "Потрібно увійти", body = String)
    ),
    security(("session" = []))
)]
pub async fn me(State(state): State<Shared>, jar: CookieJar) -> Result<Json<User>, ApiError> {
    require_user(&state, &jar).map(Json)
}

#[derive(Serialize, ToSchema)]
pub struct Greeting {
    title: String,
    text: String,
    logged_in: bool,
}

#[utoipa::path(
    get,
    path = "/api/greeting",
    tag = "auth",
    responses((status = 200, description = "Привітання залежно від часу доби та сесії", body = Greeting))
)]
pub async fn greeting(State(state): State<Shared>, jar: CookieJar) -> Json<Greeting> {
    let hour = Local::now().hour();
    let part = match hour {
        5..=11 => "Доброго ранку",
        12..=17 => "Доброго дня",
        18..=22 => "Доброго вечора",
        _ => "Доброї ночі",
    };
    match current_user(&state, &jar) {
        Some(user) => {
            let saved: i64 = state
                .db
                .lock()
                .unwrap()
                .query_row(
                    "SELECT COUNT(*) FROM saved_runs WHERE user_id = ?1",
                    params![user.id],
                    |r| r.get(0),
                )
                .unwrap_or(0);
            let text = if saved == 0 {
                "У вашій історії ще немає збережених запусків.".to_string()
            } else {
                format!("Збережених запусків в історії: {saved}.")
            };
            Json(Greeting {
                title: format!("{part}, {}!", user.name),
                text,
                logged_in: true,
            })
        }
        None => Json(Greeting {
            title: format!("{part}!"),
            text: "Увійдіть, щоб запускати пошук і зберігати результати в історії.".into(),
            logged_in: false,
        }),
    }
}

#[derive(Serialize, ToSchema)]
pub struct AdminUser {
    id: i64,
    name: String,
    email: String,
    is_admin: bool,
    created_at: i64,
    runs: i64,
}

#[utoipa::path(
    get,
    path = "/api/admin/users",
    tag = "admin",
    responses(
        (status = 200, description = "Список користувачів", body = Vec<AdminUser>),
        (status = 401, description = "Потрібно увійти", body = String),
        (status = 403, description = "Лише для адміністратора", body = String)
    ),
    security(("session" = []))
)]
pub async fn admin_users(
    State(state): State<Shared>,
    jar: CookieJar,
) -> Result<Json<Vec<AdminUser>>, ApiError> {
    require_admin(&state, &jar)?;
    let db = state.db.lock().unwrap();
    let mut stmt = db
        .prepare(
            "SELECT u.id, u.name, u.email, u.is_admin, u.created_at,
                    (SELECT COUNT(*) FROM saved_runs r WHERE r.user_id = u.id)
             FROM users u ORDER BY u.id",
        )
        .expect("prepare users");
    let users = stmt
        .query_map([], |r| {
            Ok(AdminUser {
                id: r.get(0)?,
                name: r.get(1)?,
                email: r.get(2)?,
                is_admin: r.get(3)?,
                created_at: r.get(4)?,
                runs: r.get(5)?,
            })
        })
        .expect("query users")
        .filter_map(Result::ok)
        .collect();
    Ok(Json(users))
}

#[utoipa::path(
    delete,
    path = "/api/admin/users/{id}",
    tag = "admin",
    params(("id" = i64, Path, description = "Ідентифікатор користувача")),
    responses(
        (status = 204, description = "Користувача видалено"),
        (status = 400, description = "Не можна видалити власний акаунт", body = String),
        (status = 403, description = "Лише для адміністратора", body = String),
        (status = 404, description = "Користувача не знайдено", body = String)
    ),
    security(("session" = []))
)]
pub async fn admin_delete_user(
    State(state): State<Shared>,
    jar: CookieJar,
    Path(id): Path<i64>,
) -> Result<StatusCode, ApiError> {
    let admin = require_admin(&state, &jar)?;
    if admin.id == id {
        return Err((
            StatusCode::BAD_REQUEST,
            "Не можна видалити власний акаунт".into(),
        ));
    }
    let deleted = state
        .db
        .lock()
        .unwrap()
        .execute("DELETE FROM users WHERE id = ?1", params![id])
        .unwrap_or(0);
    if deleted == 0 {
        Err((StatusCode::NOT_FOUND, "Користувача не знайдено".into()))
    } else {
        Ok(StatusCode::NO_CONTENT)
    }
}

#[derive(Serialize, ToSchema)]
pub struct SavedRun {
    id: i64,
    dataset: String,
    latex: String,
    fitness: f64,
    complexity: i64,
    generations: i64,
    models: i64,
    created_at: i64,
}

#[derive(Deserialize, ToSchema)]
pub struct SaveRequest {
    dataset: String,
    latex: String,
    fitness: f64,
    complexity: i64,
    generations: i64,
    models: i64,
    #[schema(value_type = Object)]
    snapshot: serde_json::Value,
}

#[utoipa::path(
    get,
    path = "/api/history",
    tag = "history",
    responses(
        (status = 200, description = "Останні 50 збережених запусків", body = Vec<SavedRun>),
        (status = 401, description = "Потрібно увійти", body = String)
    ),
    security(("session" = []))
)]
pub async fn history(
    State(state): State<Shared>,
    jar: CookieJar,
) -> Result<Json<Vec<SavedRun>>, ApiError> {
    let user = require_user(&state, &jar)?;
    let db = state.db.lock().unwrap();
    let mut stmt = db
        .prepare(
            "SELECT id, dataset, latex, fitness, complexity, generations, models, created_at
             FROM saved_runs WHERE user_id = ?1 ORDER BY id DESC LIMIT 50",
        )
        .expect("prepare history");
    let runs = stmt
        .query_map(params![user.id], |r| {
            Ok(SavedRun {
                id: r.get(0)?,
                dataset: r.get(1)?,
                latex: r.get(2)?,
                fitness: r.get(3)?,
                complexity: r.get(4)?,
                generations: r.get(5)?,
                models: r.get(6)?,
                created_at: r.get(7)?,
            })
        })
        .expect("query history")
        .filter_map(Result::ok)
        .collect();
    Ok(Json(runs))
}

#[utoipa::path(
    get,
    path = "/api/history/{id}",
    tag = "history",
    params(("id" = i64, Path, description = "Ідентифікатор збереженого запуску")),
    responses(
        (status = 200, description = "Повний знімок запуску", body = Object),
        (status = 401, description = "Потрібно увійти", body = String),
        (status = 404, description = "Запуск не знайдено", body = String)
    ),
    security(("session" = []))
)]
pub async fn history_item(
    State(state): State<Shared>,
    jar: CookieJar,
    Path(id): Path<i64>,
) -> Result<Json<serde_json::Value>, ApiError> {
    let user = require_user(&state, &jar)?;
    let snapshot: Option<String> = state
        .db
        .lock()
        .unwrap()
        .query_row(
            "SELECT snapshot FROM saved_runs WHERE id = ?1 AND user_id = ?2",
            params![id, user.id],
            |r| r.get(0),
        )
        .optional()
        .unwrap_or(None);
    let snapshot = snapshot.ok_or((StatusCode::NOT_FOUND, "Запуск не знайдено".to_string()))?;
    serde_json::from_str(&snapshot)
        .map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))
}

#[utoipa::path(
    post,
    path = "/api/history",
    tag = "history",
    request_body = SaveRequest,
    responses(
        (status = 201, description = "Запуск збережено"),
        (status = 400, description = "Похибка має бути скінченною", body = String),
        (status = 401, description = "Потрібно увійти", body = String)
    ),
    security(("session" = []))
)]
pub async fn save_run(
    State(state): State<Shared>,
    jar: CookieJar,
    Json(run): Json<SaveRequest>,
) -> Result<StatusCode, ApiError> {
    let user = require_user(&state, &jar)?;
    if !run.fitness.is_finite() {
        return Err((
            StatusCode::BAD_REQUEST,
            "Похибка моделі має бути скінченною".into(),
        ));
    }
    state
        .db
        .lock()
        .unwrap()
        .execute(
            "INSERT INTO saved_runs (user_id, dataset, latex, fitness, complexity, generations, models, snapshot, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
            params![
                user.id,
                run.dataset,
                run.latex,
                run.fitness,
                run.complexity,
                run.generations,
                run.models,
                run.snapshot.to_string(),
                now()
            ],
        )
        .expect("insert run");
    Ok(StatusCode::CREATED)
}
