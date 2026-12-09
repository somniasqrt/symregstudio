use axum::Router;
use utoipa::openapi::security::{ApiKey, ApiKeyValue, SecurityScheme};
use utoipa::{Modify, OpenApi};
use utoipa_swagger_ui::SwaggerUi;

use crate::{Shared, auth};

#[derive(OpenApi)]
#[openapi(
    info(
        title = "SymRegStudio API",
        version = "0.1.0",
        description = "REST API для запусків символьної регресії, облікових записів, історії та адміністрування. Захищені маршрути використовують cookie `session`, яку встановлюють /api/login або /api/register."
    ),
    paths(
        crate::create_run,
        crate::step_run,
        crate::delete_run,
        auth::register,
        auth::login,
        auth::logout,
        auth::me,
        auth::greeting,
        auth::history,
        auth::save_run,
        auth::history_item,
        auth::admin_users,
        auth::admin_delete_user
    ),
    modifiers(&SessionCookie),
    tags(
        (name = "runs", description = "Запуски пошуку"),
        (name = "auth", description = "Обліковий запис і сесія"),
        (name = "history", description = "Збережені запуски"),
        (name = "admin", description = "Адміністрування")
    )
)]
struct ApiDoc;

struct SessionCookie;

impl Modify for SessionCookie {
    fn modify(&self, openapi: &mut utoipa::openapi::OpenApi) {
        let components = openapi.components.get_or_insert_with(Default::default);
        components.add_security_scheme(
            "session",
            SecurityScheme::ApiKey(ApiKey::Cookie(ApiKeyValue::new("session"))),
        );
    }
}

pub fn swagger() -> Router<Shared> {
    SwaggerUi::new("/swagger")
        .url("/api/openapi.json", ApiDoc::openapi())
        .into()
}
