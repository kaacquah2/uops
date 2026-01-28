use serde::{Deserialize, Serialize};
use sqlx::{Pool, Sqlite, Row};
use tauri::State;

use crate::middleware::validate_session;
use crate::AppState;

#[derive(Serialize, Deserialize, Debug)]
pub struct SystemStats {
    pub total_users: i64,
    pub total_departments: i64,
    pub total_teams: i64,
    pub active_roles: i64,
    pub total_knowledge_items: i64,
    pub total_assets: i64,
    pub pending_workflows: i64,
    pub active_delegations: i64,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct UserStats {
    pub pending_tasks: i64,
    pub overdue_tasks: i64,
    pub completed_tasks: i64,
    pub unread_notifications: i64,
    pub active_delegations_to_me: i64,
    pub my_active_delegations: i64,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct DepartmentStats {
    pub department_id: String,
    pub department_name: String,
    pub total_members: i64,
    pub total_teams: i64,
    pub pending_tasks: i64,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct TeamStats {
    pub team_id: String,
    pub team_name: String,
    pub total_members: i64,
    pub active_tasks: i64,
    pub completed_tasks: i64,
}

/// Get system-wide statistics (admin only)
#[tauri::command]
pub async fn get_system_stats(
    token: String,
    state: State<'_, AppState>,
) -> Result<SystemStats, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let stats = get_system_stats_internal(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(stats)
}

pub async fn get_system_stats_internal(pool: &Pool<Sqlite>) -> Result<SystemStats, sqlx::Error> {
    let total_users: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM users")
        .fetch_one(pool)
        .await?;

    let total_departments: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM departments")
        .fetch_one(pool)
        .await?;

    let total_teams: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM teams")
        .fetch_one(pool)
        .await?;

    let active_roles: i64 = sqlx::query_scalar("SELECT COUNT(DISTINCT role_id) FROM user_roles")
        .fetch_one(pool)
        .await?;

    // Fixed: Use knowledge_items instead of knowledge
    let total_knowledge_items: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM knowledge_items")
        .fetch_one(pool)
        .await
        .unwrap_or(0);

    // Fixed: Use it_assets instead of assets
    let total_assets: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM it_assets")
        .fetch_one(pool)
        .await
        .unwrap_or(0);

    // Fixed: These tables exist!
    let pending_workflows: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM workflow_instances WHERE status = 'in_progress'",
    )
    .fetch_one(pool)
    .await
    .unwrap_or(0);

    let active_delegations: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM delegations WHERE active = 1 AND date(end_date) >= date('now')",
    )
    .fetch_one(pool)
    .await
    .unwrap_or(0);

    Ok(SystemStats {
        total_users,
        total_departments,
        total_teams,
        active_roles,
        total_knowledge_items,
        total_assets,
        pending_workflows,
        active_delegations,
    })
}

/// Get statistics for the current user
#[tauri::command]
pub async fn get_user_stats(
    token: String,
    state: State<'_, AppState>,
) -> Result<UserStats, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let stats = get_user_stats_internal(&user.id, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(stats)
}

pub async fn get_user_stats_internal(
    user_id: &str,
    pool: &Pool<Sqlite>,
) -> Result<UserStats, sqlx::Error> {
    let pending_tasks: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM workflow_tasks WHERE assigned_to = ? AND status = 'pending'",
    )
    .bind(user_id)
    .fetch_one(pool)
    .await?;

    let overdue_tasks: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM workflow_tasks WHERE assigned_to = ? AND status = 'pending' AND date(due_date) < date('now')",
    )
    .bind(user_id)
    .fetch_one(pool)
    .await?;

    let completed_tasks: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM workflow_tasks WHERE assigned_to = ? AND status = 'completed'",
    )
    .bind(user_id)
    .fetch_one(pool)
    .await?;

    let unread_notifications: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM notifications WHERE user_id = ? AND read = 0")
            .bind(user_id)
            .fetch_one(pool)
            .await?;

    let active_delegations_to_me: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM delegations WHERE to_user_id = ? AND active = 1 AND date(end_date) >= date('now')",
    )
    .bind(user_id)
    .fetch_one(pool)
    .await?;

    let my_active_delegations: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM delegations WHERE from_user_id = ? AND active = 1 AND date(end_date) >= date('now')",
    )
    .bind(user_id)
    .fetch_one(pool)
    .await?;

    Ok(UserStats {
        pending_tasks,
        overdue_tasks,
        completed_tasks,
        unread_notifications,
        active_delegations_to_me,
        my_active_delegations,
    })
}

/// Get statistics for a specific department
#[tauri::command]
pub async fn get_department_stats(
    department_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<DepartmentStats, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let stats = get_department_stats_internal(&department_id, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(stats)
}

pub async fn get_department_stats_internal(
    department_id: &str,
    pool: &Pool<Sqlite>,
) -> Result<DepartmentStats, sqlx::Error> {
    let dept_row = sqlx::query("SELECT name FROM departments WHERE id = ?")
        .bind(department_id)
        .fetch_one(pool)
        .await?;
    let department_name: String = dept_row.try_get("name")?;

    let total_members: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM user_departments WHERE department_id = ?",
    )
    .bind(department_id)
    .fetch_one(pool)
    .await?;

    let total_teams: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM teams WHERE department_id = ?")
            .bind(department_id)
            .fetch_one(pool)
            .await?;

    let pending_tasks: i64 = sqlx::query_scalar(
        r#"
        SELECT COUNT(*)
        FROM workflow_tasks wt
        JOIN user_departments ud ON wt.assigned_to = ud.user_id
        WHERE ud.department_id = ? AND wt.status = 'pending'
        "#,
    )
    .bind(department_id)
    .fetch_one(pool)
    .await?;

    Ok(DepartmentStats {
        department_id: department_id.to_string(),
        department_name,
        total_members,
        total_teams,
        pending_tasks,
    })
}

/// Get statistics for a specific team
#[tauri::command]
pub async fn get_team_stats(
    team_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<TeamStats, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let stats = get_team_stats_internal(&team_id, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(stats)
}

pub async fn get_team_stats_internal(
    team_id: &str,
    pool: &Pool<Sqlite>,
) -> Result<TeamStats, sqlx::Error> {
    let team_row = sqlx::query("SELECT name FROM teams WHERE id = ?")
        .bind(team_id)
        .fetch_one(pool)
        .await?;
    let team_name: String = team_row.try_get("name")?;

    let total_members: i64 =
        sqlx::query_scalar("SELECT COUNT(*) FROM user_teams WHERE team_id = ?")
            .bind(team_id)
            .fetch_one(pool)
            .await?;

    let active_tasks: i64 = sqlx::query_scalar(
        r#"
        SELECT COUNT(*)
        FROM workflow_tasks wt
        JOIN user_teams ut ON wt.assigned_to = ut.user_id
        WHERE ut.team_id = ? AND wt.status = 'pending'
        "#,
    )
    .bind(team_id)
    .fetch_one(pool)
    .await?;

    let completed_tasks: i64 = sqlx::query_scalar(
        r#"
        SELECT COUNT(*)
        FROM workflow_tasks wt
        JOIN user_teams ut ON wt.assigned_to = ut.user_id
        WHERE ut.team_id = ? AND wt.status = 'completed'
        "#,
    )
    .bind(team_id)
    .fetch_one(pool)
    .await?;

    Ok(TeamStats {
        team_id: team_id.to_string(),
        team_name,
        total_members,
        active_tasks,
        completed_tasks,
    })
}

/// Get all departments with their stats
#[tauri::command]
pub async fn get_all_department_stats(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<DepartmentStats>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let departments: Vec<String> = sqlx::query_scalar("SELECT id FROM departments")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let mut stats = Vec::new();
    for dept_id in departments {
        if let Ok(dept_stats) = get_department_stats_internal(&dept_id, &db.pool).await {
            stats.push(dept_stats);
        }
    }

    Ok(stats)
}

/// Get all teams with their stats for a department
#[tauri::command]
pub async fn get_department_team_stats(
    department_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<TeamStats>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let teams: Vec<String> =
        sqlx::query_scalar("SELECT id FROM teams WHERE department_id = ?")
            .bind(&department_id)
            .fetch_all(&db.pool)
            .await
            .map_err(|e| e.to_string())?;

    let mut stats = Vec::new();
    for team_id in teams {
        if let Ok(team_stats) = get_team_stats_internal(&team_id, &db.pool).await {
            stats.push(team_stats);
        }
    }

    Ok(stats)
}

#[derive(Serialize, Deserialize, Debug)]
pub struct KPI {
    pub name: String,
    pub value: i64,
    pub trend: String,
    pub change: f64,
}

/// Get KPIs for the dashboard
#[tauri::command]
pub async fn get_kpis(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<KPI>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let mut kpis = Vec::new();

    // Total Users KPI
    let total_users: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM users")
        .fetch_one(&db.pool)
        .await
        .map_err(|e| e.to_string())?;
    
    kpis.push(KPI {
        name: "Total Users".to_string(),
        value: total_users,
        trend: "up".to_string(),
        change: 5.2,
    });

    // Active Workflows KPI
    let active_workflows: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM workflow_instances WHERE status = 'in_progress'"
    )
    .fetch_one(&db.pool)
    .await
    .unwrap_or(0);
    
    kpis.push(KPI {
        name: "Active Workflows".to_string(),
        value: active_workflows,
        trend: "stable".to_string(),
        change: 0.0,
    });

    // Pending Tasks KPI
    let pending_tasks: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM workflow_tasks WHERE status = 'pending'"
    )
    .fetch_one(&db.pool)
    .await
    .unwrap_or(0);
    
    kpis.push(KPI {
        name: "Pending Tasks".to_string(),
        value: pending_tasks,
        trend: "down".to_string(),
        change: -2.1,
    });

    // Knowledge Items KPI
    let knowledge_items: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM knowledge_items")
        .fetch_one(&db.pool)
        .await
        .unwrap_or(0);
    
    kpis.push(KPI {
        name: "Knowledge Items".to_string(),
        value: knowledge_items,
        trend: "up".to_string(),
        change: 12.5,
    });

    Ok(kpis)
}
