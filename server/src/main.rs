mod auth;
mod docs;
mod latex;

use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};

use axum::extract::{Path, State};
use axum::http::StatusCode;
use axum::routing::{delete, get, post};
use axum::{Json, Router};
use axum_extra::extract::cookie::CookieJar;
use distill_core::ast::{BinaryOp, OperatorSet, UnaryOp};
use distill_core::config::{Config, Fitness};
use distill_core::dataset::Dataset;
use distill_core::engine::Engine;
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;

struct Run {
    owner: i64,
    engine: Engine,
    names: Vec<String>,
    inputs: Vec<Vec<f64>>,
}

struct AppState {
    runs: Mutex<HashMap<u64, Arc<Mutex<Run>>>>,
    next_id: AtomicU64,
    db: Mutex<rusqlite::Connection>,
}

type Shared = Arc<AppState>;
type ApiError = (StatusCode, String);

#[derive(Deserialize, ToSchema)]
struct CreateRun {
    header: Vec<String>,
    rows: Vec<Vec<f64>>,
    params: Params,
}

#[derive(Deserialize, ToSchema)]
struct Params {
    population: usize,
    tournament: usize,
    generations: Option<usize>,
    target: f64,
    metric: String,
    unary: Vec<String>,
    binary: Vec<String>,
    seed: Option<u64>,
}

#[derive(Serialize, ToSchema)]
struct Created {
    id: u64,
    seed: u64,
}

#[derive(Deserialize, ToSchema)]
struct StepRequest {
    n: usize,
}

#[derive(Serialize, ToSchema)]
struct Point {
    generation: usize,
    best: f64,
    mean: f64,
    front_mean: f64,
}

#[derive(Serialize, ToSchema)]
struct ModelOut {
    latex: String,
    formula: String,
    fitness: f64,
    complexity: usize,
    predictions: Vec<f64>,
}

#[derive(Serialize, ToSchema)]
struct StepResponse {
    generation: usize,
    done: bool,
    history: Vec<Point>,
    front: Vec<ModelOut>,
    knee: usize,
}

#[tokio::main]
async fn main() {
    let state: Shared = Arc::new(AppState {
        runs: Mutex::new(HashMap::new()),
        next_id: AtomicU64::new(0),
        db: auth::open_db("database.db"),
    });
    let app = Router::new()
        .route("/api/runs", post(create_run))
        .route("/api/runs/{id}/step", post(step_run))
        .route("/api/runs/{id}", delete(delete_run))
        .route("/api/register", post(auth::register))
        .route("/api/login", post(auth::login))
        .route("/api/logout", post(auth::logout))
        .route("/api/me", get(auth::me))
        .route("/api/greeting", get(auth::greeting))
        .route("/api/history", get(auth::history).post(auth::save_run))
        .route("/api/history/{id}", get(auth::history_item))
        .route("/api/admin/users", get(auth::admin_users))
        .route("/api/admin/users/{id}", delete(auth::admin_delete_user))
        .merge(docs::swagger())
        .with_state(state);

    let listener = tokio::net::TcpListener::bind("127.0.0.1:3000")
        .await
        .unwrap();
    println!("listening on http://127.0.0.1:3000");
    axum::serve(listener, app).await.unwrap();
}

#[utoipa::path(
    post,
    path = "/api/runs",
    tag = "runs",
    request_body = CreateRun,
    responses(
        (status = 200, description = "Запуск створено", body = Created),
        (status = 400, description = "Некоректні дані або параметри", body = String),
        (status = 401, description = "Потрібно увійти", body = String)
    ),
    security(("session" = []))
)]
async fn create_run(
    State(state): State<Shared>,
    jar: CookieJar,
    Json(req): Json<CreateRun>,
) -> Result<Json<Created>, ApiError> {
    let user = auth::require_user(&state, &jar)?;
    let bad = |msg: String| (StatusCode::BAD_REQUEST, msg);

    if req.header.len() < 2 {
        return Err(bad(
            "need at least one input column and one output column".into()
        ));
    }
    let n_in = req.header.len() - 1;
    let names: Vec<String> = req.header[..n_in].to_vec();
    let name_refs: Vec<&str> = names.iter().map(|s| s.as_str()).collect();
    let mut inputs = Vec::with_capacity(req.rows.len());
    let mut outputs = Vec::with_capacity(req.rows.len());
    for row in &req.rows {
        if row.len() != req.header.len() {
            return Err(bad("row length does not match header".into()));
        }
        inputs.push(row[..n_in].to_vec());
        outputs.push(row[n_in]);
    }
    let dataset = Dataset::new(&name_refs, inputs.clone(), &req.header[n_in], outputs)
        .map_err(|e| bad(e.to_string()))?;

    let p = req.params;
    let config = Config {
        population_size: p.population,
        tournament_size: p.tournament,
        max_generations: p.generations,
        target_fitness: p.target,
        fitness: parse_metric(&p.metric)
            .ok_or_else(|| bad(format!("unknown metric {}", p.metric)))?,
        ops: parse_ops(&p.unary, &p.binary).map_err(bad)?,
        seed: Some(p.seed.unwrap_or_else(js_safe_seed)),
        ..Default::default()
    };
    let engine = Engine::new(config, dataset).map_err(|e| bad(e.to_string()))?;

    let id = state.next_id.fetch_add(1, Ordering::Relaxed);
    let seed = engine.seed();
    let run = Run {
        owner: user.id,
        engine,
        names,
        inputs,
    };
    state
        .runs
        .lock()
        .unwrap()
        .insert(id, Arc::new(Mutex::new(run)));
    Ok(Json(Created { id, seed }))
}

#[utoipa::path(
    post,
    path = "/api/runs/{id}/step",
    tag = "runs",
    params(("id" = u64, Path, description = "Ідентифікатор запуску")),
    request_body = StepRequest,
    responses(
        (status = 200, description = "Результат після n поколінь", body = StepResponse),
        (status = 401, description = "Потрібно увійти", body = String),
        (status = 403, description = "Запуск належить іншому користувачу", body = String),
        (status = 404, description = "Запуск не знайдено", body = String)
    ),
    security(("session" = []))
)]
async fn step_run(
    State(state): State<Shared>,
    jar: CookieJar,
    Path(id): Path<u64>,
    Json(req): Json<StepRequest>,
) -> Result<Json<StepResponse>, ApiError> {
    let user = auth::require_user(&state, &jar)?;
    let run = owned_run(&state, id, user.id)?;
    let n = req.n.clamp(1, 1000);

    let response = tokio::task::spawn_blocking(move || {
        let mut run = run.lock().unwrap();
        let mut history = Vec::new();
        let mut report = run.engine.step();
        history.push(Point {
            generation: report.generation,
            best: report.best_fitness,
            mean: report.mean_fitness,
            front_mean: report.front_mean_fitness,
        });
        for _ in 1..n {
            if report.done {
                break;
            }
            report = run.engine.step();
            history.push(Point {
                generation: report.generation,
                best: report.best_fitness,
                mean: report.mean_fitness,
                front_mean: report.front_mean_fitness,
            });
        }
        let front = report
            .front
            .iter()
            .map(|m| ModelOut {
                latex: latex::to_latex(&m.node, &run.names),
                formula: m.node.to_string(),
                fitness: m.fitness,
                complexity: m.complexity,
                predictions: run.inputs.iter().map(|row| m.node.evaluate(row)).collect(),
            })
            .collect();
        StepResponse {
            generation: report.generation,
            done: report.done,
            history,
            front,
            knee: report.knee,
        }
    })
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    Ok(Json(response))
}

#[utoipa::path(
    delete,
    path = "/api/runs/{id}",
    tag = "runs",
    params(("id" = u64, Path, description = "Ідентифікатор запуску")),
    responses(
        (status = 204, description = "Запуск видалено"),
        (status = 401, description = "Потрібно увійти", body = String),
        (status = 403, description = "Запуск належить іншому користувачу", body = String),
        (status = 404, description = "Запуск не знайдено", body = String)
    ),
    security(("session" = []))
)]
async fn delete_run(
    State(state): State<Shared>,
    jar: CookieJar,
    Path(id): Path<u64>,
) -> Result<StatusCode, ApiError> {
    let user = auth::require_user(&state, &jar)?;
    owned_run(&state, id, user.id)?;
    state.runs.lock().unwrap().remove(&id);
    Ok(StatusCode::NO_CONTENT)
}

fn owned_run(state: &Shared, id: u64, user_id: i64) -> Result<Arc<Mutex<Run>>, ApiError> {
    let run = state
        .runs
        .lock()
        .unwrap()
        .get(&id)
        .cloned()
        .ok_or((StatusCode::NOT_FOUND, format!("run {id} not found")))?;
    if run.lock().unwrap().owner != user_id {
        return Err((StatusCode::FORBIDDEN, "Це не ваш запуск".into()));
    }
    Ok(run)
}

fn js_safe_seed() -> u64 {
    let nanos = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_nanos() as u64)
        .unwrap_or(0);
    nanos & ((1u64 << 53) - 1)
}

fn parse_metric(s: &str) -> Option<Fitness> {
    match s {
        "mse" => Some(Fitness::Mse),
        "mae" => Some(Fitness::Mae),
        "logabs" => Some(Fitness::LogAbsErr),
        "r2" => Some(Fitness::RSquared),
        _ => None,
    }
}

fn parse_ops(unary: &[String], binary: &[String]) -> Result<OperatorSet, String> {
    let u = unary
        .iter()
        .map(|s| match s.as_str() {
            "neg" => Ok(UnaryOp::Neg),
            "abs" => Ok(UnaryOp::Abs),
            "sin" => Ok(UnaryOp::Sin),
            "cos" => Ok(UnaryOp::Cos),
            "tan" => Ok(UnaryOp::Tan),
            "cot" => Ok(UnaryOp::Cot),
            "exp" => Ok(UnaryOp::Exp),
            "ln" => Ok(UnaryOp::Ln),
            other => Err(format!("unknown unary op {other}")),
        })
        .collect::<Result<Vec<_>, _>>()?;
    let b = binary
        .iter()
        .map(|s| match s.as_str() {
            "add" => Ok(BinaryOp::Add),
            "sub" => Ok(BinaryOp::Sub),
            "mul" => Ok(BinaryOp::Mul),
            "div" => Ok(BinaryOp::Div),
            "pow" => Ok(BinaryOp::Pow),
            other => Err(format!("unknown binary op {other}")),
        })
        .collect::<Result<Vec<_>, _>>()?;
    Ok(OperatorSet::new(u, b))
}
