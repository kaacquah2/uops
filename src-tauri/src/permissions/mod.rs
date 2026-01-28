use serde::{Deserialize, Serialize};
use sqlx::{Pool, Row, Sqlite};

use crate::error::AppResult;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Permission {
    pub id: String,
    pub module: String,
    pub resource: String,
    pub action: String,
    pub description: Option<String>,
}

impl Permission {
    pub fn new(module: &str, resource: &str, action: &str) -> Self {
        Self {
            id: format!("{}:{}:{}", module, resource, action),
            module: module.to_string(),
            resource: resource.to_string(),
            action: action.to_string(),
            description: None,
        }
    }

    pub fn to_string(&self) -> String {
        format!("{}:{}:{}", self.module, self.resource, self.action)
    }

    pub fn matches(&self, required: &Permission) -> bool {
        let module_match = self.module == "*" || self.module == required.module;
        let resource_match = self.resource == "*" || self.resource == required.resource;
        let action_match = self.action == "*" || self.action == required.action;

        module_match && resource_match && action_match
    }
}

/// Check if a user has a specific permission
pub async fn check_permission(
    user_id: &str,
    required_permission: &Permission,
    pool: &Pool<Sqlite>,
) -> AppResult<bool> {
    let user_permissions = get_user_permissions(user_id, pool).await?;

    // Check if any user permission matches the required permission
    for perm in user_permissions {
        if perm.matches(required_permission) {
            return Ok(true);
        }
    }

    Ok(false)
}

/// Get all permissions for a user based on their roles
pub async fn get_user_permissions(
    user_id: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<Vec<Permission>> {
    let rows = sqlx::query(
        r#"
        SELECT DISTINCT p.id, p.module, p.resource, p.action, p.description
        FROM permissions p
        INNER JOIN role_permissions rp ON p.id = rp.permission_id
        INNER JOIN user_roles ur ON rp.role_id = ur.role_id
        WHERE ur.user_id = ? AND rp.granted = 1
        "#,
    )
    .bind(user_id)
    .fetch_all(pool)
    .await?;

    let permissions = rows
        .iter()
        .map(|row| Permission {
            id: row.get("id"),
            module: row.get("module"),
            resource: row.get("resource"),
            action: row.get("action"),
            description: row.get("description"),
        })
        .collect();

    Ok(permissions)
}

/// Get user roles
pub async fn get_user_roles(user_id: &str, pool: &Pool<Sqlite>) -> AppResult<Vec<String>> {
    let rows = sqlx::query(
        r#"
        SELECT role_id
        FROM user_roles
        WHERE user_id = ?
        "#,
    )
    .bind(user_id)
    .fetch_all(pool)
    .await?;

    let roles = rows
        .iter()
        .map(|row| row.get::<String, _>("role_id"))
        .collect();

    Ok(roles)
}

/// Check if user has a specific role
pub async fn has_role(user_id: &str, role_id: &str, pool: &Pool<Sqlite>) -> AppResult<bool> {
    let count: i64 = sqlx::query_scalar(
        r#"
        SELECT COUNT(*)
        FROM user_roles
        WHERE user_id = ? AND role_id = ?
        "#,
    )
    .bind(user_id)
    .bind(role_id)
    .fetch_one(pool)
    .await?;

    Ok(count > 0)
}

/// Assign a role to a user
pub async fn assign_role(
    user_id: &str,
    role_id: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<()> {
    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        INSERT OR IGNORE INTO user_roles (user_id, role_id, assigned_at)
        VALUES (?, ?, ?)
        "#,
    )
    .bind(user_id)
    .bind(role_id)
    .bind(&now)
    .execute(pool)
    .await?;

    Ok(())
}

/// Remove a role from a user
pub async fn remove_role(
    user_id: &str,
    role_id: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<()> {
    sqlx::query(
        r#"
        DELETE FROM user_roles
        WHERE user_id = ? AND role_id = ?
        "#,
    )
    .bind(user_id)
    .bind(role_id)
    .execute(pool)
    .await?;

    Ok(())
}

/// Get permission string format for frontend
pub async fn get_user_permission_strings(
    user_id: &str,
    pool: &Pool<Sqlite>,
) -> AppResult<Vec<String>> {
    let permissions = get_user_permissions(user_id, pool).await?;
    Ok(permissions.iter().map(|p| p.to_string()).collect())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_permission_matching() {
        let wildcard_perm = Permission::new("*", "*", "*");
        let specific_perm = Permission::new("knowledge", "items", "read");

        assert!(wildcard_perm.matches(&specific_perm));

        let module_wildcard = Permission::new("knowledge", "*", "*");
        assert!(module_wildcard.matches(&specific_perm));

        let action_wildcard = Permission::new("knowledge", "items", "*");
        assert!(action_wildcard.matches(&specific_perm));

        let exact_match = Permission::new("knowledge", "items", "read");
        assert!(exact_match.matches(&specific_perm));

        let no_match = Permission::new("assets", "items", "read");
        assert!(!no_match.matches(&specific_perm));
    }
}
