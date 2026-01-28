use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use uuid::Uuid;

use crate::middleware::validate_session;
use crate::AppState;

// ============================================
// DATA STRUCTURES
// ============================================

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct Contract {
    pub id: String,
    pub contract_number: String,
    pub title: String,
    pub contract_type: String,
    pub party_name: String,
    pub start_date: String,
    pub end_date: Option<String>,
    pub value: Option<f64>,
    pub currency: String,
    pub status: String,
    pub document_url: Option<String>,
    pub created_by: String,
    pub reviewed_by: Option<String>,
    pub signed_at: Option<String>,
    pub created_at: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct LegalCase {
    pub id: String,
    pub case_number: String,
    pub title: String,
    pub case_type: String,
    pub description: Option<String>,
    pub status: String,
    pub priority: String,
    pub assigned_to: Option<String>,
    pub opposing_party: Option<String>,
    pub filing_date: Option<String>,
    pub resolution: Option<String>,
    pub created_at: String,
    pub closed_at: Option<String>,
}

// ============================================
// CONTRACTS
// ============================================

#[tauri::command]
pub async fn create_contract(
    title: String,
    contract_type: String,
    party_name: String,
    start_date: String,
    end_date: Option<String>,
    value: Option<f64>,
    currency: Option<String>,
    document_url: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<Contract, String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let contract_number = format!("CNT-{}", chrono::Utc::now().format("%Y%m%d-%H%M%S"));
    let now = chrono::Utc::now().to_rfc3339();
    let currency = currency.unwrap_or_else(|| "USD".to_string());

    sqlx::query(
        r#"
        INSERT INTO contracts (
            id, contract_number, title, contract_type, party_name, 
            start_date, end_date, value, currency, status, 
            document_url, created_by, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&contract_number)
    .bind(&title)
    .bind(&contract_type)
    .bind(&party_name)
    .bind(&start_date)
    .bind(&end_date)
    .bind(value)
    .bind(&currency)
    .bind(&document_url)
    .bind(&user.id)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(Contract {
        id,
        contract_number,
        title,
        contract_type,
        party_name,
        start_date,
        end_date,
        value,
        currency,
        status: "draft".to_string(),
        document_url,
        created_by: user.id,
        reviewed_by: None,
        signed_at: None,
        created_at: now,
    })
}

#[tauri::command]
pub async fn get_contracts(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<Contract>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query("SELECT * FROM contracts ORDER BY created_at DESC")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let contracts = rows
        .into_iter()
        .map(|row| Contract {
            id: row.try_get("id").unwrap(),
            contract_number: row.try_get("contract_number").unwrap(),
            title: row.try_get("title").unwrap(),
            contract_type: row.try_get("contract_type").unwrap(),
            party_name: row.try_get("party_name").unwrap(),
            start_date: row.try_get("start_date").unwrap(),
            end_date: row.try_get("end_date").ok(),
            value: row.try_get("value").ok(),
            currency: row.try_get("currency").unwrap_or_else(|_| "USD".to_string()),
            status: row.try_get("status").unwrap(),
            document_url: row.try_get("document_url").ok(),
            created_by: row.try_get("created_by").unwrap(),
            reviewed_by: row.try_get("reviewed_by").ok(),
            signed_at: row.try_get("signed_at").ok(),
            created_at: row.try_get("created_at").unwrap(),
        })
        .collect();

    Ok(contracts)
}

#[tauri::command]
pub async fn update_contract_status(
    contract_id: String,
    status: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let signed_at = if status == "active" {
        Some(chrono::Utc::now().to_rfc3339())
    } else {
        None
    };

    let mut query = "UPDATE contracts SET status = ?".to_string();
    let mut params: Vec<String> = vec![status.clone()];

    if status == "review" || status == "active" {
        query.push_str(", reviewed_by = ?");
        params.push(user.id.clone());
    }

    if let Some(signed) = &signed_at {
        query.push_str(", signed_at = ?");
        params.push(signed.clone());
    }

    query.push_str(" WHERE id = ?");
    params.push(contract_id.clone());

    sqlx::query(&query)
        .bind(&params[0])
        .bind(if params.len() > 2 { Some(&params[1]) } else { None })
        .bind(if params.len() > 3 { Some(&params[2]) } else { None })
        .bind(&contract_id)
        .execute(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn delete_contract(
    contract_id: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    sqlx::query("DELETE FROM contracts WHERE id = ?")
        .bind(&contract_id)
        .execute(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}

// ============================================
// LEGAL CASES
// ============================================

#[tauri::command]
pub async fn create_legal_case(
    title: String,
    case_type: String,
    description: Option<String>,
    priority: Option<String>,
    assigned_to: Option<String>,
    opposing_party: Option<String>,
    filing_date: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<LegalCase, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let id = Uuid::new_v4().to_string();
    let case_number = format!("CASE-{}", chrono::Utc::now().format("%Y%m%d-%H%M%S"));
    let now = chrono::Utc::now().to_rfc3339();
    let priority = priority.unwrap_or_else(|| "medium".to_string());

    sqlx::query(
        r#"
        INSERT INTO legal_cases (
            id, case_number, title, case_type, description,
            status, priority, assigned_to, opposing_party,
            filing_date, created_at
        ) VALUES (?, ?, ?, ?, ?, 'open', ?, ?, ?, ?, ?)
        "#,
    )
    .bind(&id)
    .bind(&case_number)
    .bind(&title)
    .bind(&case_type)
    .bind(&description)
    .bind(&priority)
    .bind(&assigned_to)
    .bind(&opposing_party)
    .bind(&filing_date)
    .bind(&now)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(LegalCase {
        id,
        case_number,
        title,
        case_type,
        description,
        status: "open".to_string(),
        priority,
        assigned_to,
        opposing_party,
        filing_date,
        resolution: None,
        created_at: now,
        closed_at: None,
    })
}

#[tauri::command]
pub async fn get_legal_cases(
    token: String,
    state: State<'_, AppState>,
) -> Result<Vec<LegalCase>, String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let rows = sqlx::query("SELECT * FROM legal_cases ORDER BY created_at DESC")
        .fetch_all(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let cases = rows
        .into_iter()
        .map(|row| LegalCase {
            id: row.try_get("id").unwrap(),
            case_number: row.try_get("case_number").unwrap(),
            title: row.try_get("title").unwrap(),
            case_type: row.try_get("case_type").unwrap(),
            description: row.try_get("description").ok(),
            status: row.try_get("status").unwrap(),
            priority: row.try_get("priority").unwrap(),
            assigned_to: row.try_get("assigned_to").ok(),
            opposing_party: row.try_get("opposing_party").ok(),
            filing_date: row.try_get("filing_date").ok(),
            resolution: row.try_get("resolution").ok(),
            created_at: row.try_get("created_at").unwrap(),
            closed_at: row.try_get("closed_at").ok(),
        })
        .collect();

    Ok(cases)
}

#[tauri::command]
pub async fn update_legal_case(
    case_id: String,
    status: Option<String>,
    assigned_to: Option<String>,
    resolution: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let mut updates = Vec::new();
    let mut query = "UPDATE legal_cases SET ".to_string();

    if let Some(s) = &status {
        updates.push("status = ?");
        if s == "closed" || s == "settled" {
            updates.push("closed_at = datetime('now')");
        }
    }

    if assigned_to.is_some() {
        updates.push("assigned_to = ?");
    }

    if resolution.is_some() {
        updates.push("resolution = ?");
    }

    if updates.is_empty() {
        return Ok(());
    }

    query.push_str(&updates.join(", "));
    query.push_str(" WHERE id = ?");

    let mut q = sqlx::query(&query);
    
    if let Some(s) = status {
        q = q.bind(s);
    }
    if let Some(a) = assigned_to {
        q = q.bind(a);
    }
    if let Some(r) = resolution {
        q = q.bind(r);
    }
    q = q.bind(case_id);

    q.execute(&db.pool)
        .await
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub async fn close_legal_case(
    case_id: String,
    resolution: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let db = state.db.lock().await;
    let _user = validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let now = chrono::Utc::now().to_rfc3339();

    sqlx::query(
        r#"
        UPDATE legal_cases 
        SET status = 'closed', resolution = ?, closed_at = ?
        WHERE id = ?
        "#,
    )
    .bind(&resolution)
    .bind(&now)
    .bind(&case_id)
    .execute(&db.pool)
    .await
    .map_err(|e| e.to_string())?;

    Ok(())
}
