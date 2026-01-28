use serde::{Deserialize, Serialize};
use thiserror::Error;

#[derive(Error, Debug)]
pub enum AppError {
    #[error("Database error: {0}")]
    Database(#[from] sqlx::Error),

    #[error("Authentication failed: {0}")]
    Auth(String),

    #[error("Encryption error: {0}")]
    Encryption(String),

    #[error("Not found: {0}")]
    NotFound(String),

    #[error("Permission denied: {0}")]
    PermissionDenied(String),

    #[error("Validation error: {0}")]
    Validation(String),

    #[error("Sync error: {0}")]
    Sync(String),

    #[error("Internal error: {0}")]
    Internal(String),

    #[error("Timeout: {0}")]
    Timeout(String),

    #[error("Serialization error: {0}")]
    Serialization(String),
}

#[derive(Serialize, Deserialize)]
#[allow(dead_code)]
pub struct ErrorResponse {
    pub error: String,
    pub code: String,
}

impl From<AppError> for ErrorResponse {
    fn from(error: AppError) -> Self {
        ErrorResponse {
            error: error.to_string(),
            code: match error {
                AppError::Database(_) => "DATABASE_ERROR",
                AppError::Auth(_) => "AUTH_ERROR",
                AppError::Encryption(_) => "ENCRYPTION_ERROR",
                AppError::NotFound(_) => "NOT_FOUND",
                AppError::PermissionDenied(_) => "PERMISSION_DENIED",
                AppError::Validation(_) => "VALIDATION_ERROR",
                AppError::Sync(_) => "SYNC_ERROR",
                AppError::Internal(_) => "INTERNAL_ERROR",
                AppError::Timeout(_) => "TIMEOUT_ERROR",
                AppError::Serialization(_) => "SERIALIZATION_ERROR",
            }
            .to_string(),
        }
    }
}

impl From<AppError> for String {
    fn from(error: AppError) -> Self {
        error.to_string()
    }
}

impl From<serde_json::Error> for AppError {
    fn from(error: serde_json::Error) -> Self {
        AppError::Serialization(error.to_string())
    }
}

pub type AppResult<T> = Result<T, AppError>;
