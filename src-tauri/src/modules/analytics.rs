use serde::{Deserialize, Serialize};
use sqlx::Row;
use tauri::State;
use std::collections::HashMap;

use crate::middleware::validate_session;
use crate::AppState;

#[derive(Serialize, Deserialize, Debug)]
pub struct AnalyticsQuery {
    pub metric: String,
    pub aggregation: String, // sum, avg, count, min, max
    pub group_by: Option<String>,
    pub time_range: Option<String>, // day, week, month, quarter, year
    pub filters: Option<HashMap<String, String>>,
    pub limit: Option<i64>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct AnalyticsResult {
    pub labels: Vec<String>,
    pub datasets: Vec<Dataset>,
    pub summary: HashMap<String, f64>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct Dataset {
    pub name: String,
    pub data: Vec<f64>,
    pub metadata: Option<HashMap<String, String>>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct DrillDownRequest {
    pub metric: String,
    pub dimension: String,
    pub value: String,
    pub sub_dimension: Option<String>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct TrendForecast {
    pub historical: Vec<f64>,
    pub forecast: Vec<f64>,
    pub confidence_interval: Option<(Vec<f64>, Vec<f64>)>,
    pub trend: String, // increasing, decreasing, stable
    pub accuracy: f64,
}

/// Execute custom analytics query
#[tauri::command]
pub async fn execute_analytics_query(
    query: AnalyticsQuery,
    token: String,
    state: State<'_, AppState>,
) -> Result<AnalyticsResult, String> {
    let db = state.db.lock().await;
    
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Build SQL query based on metric and aggregation
    let sql_query = build_analytics_query(&query);
    
    let rows = sqlx::query(&sql_query)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Query execution failed: {}", e))?;

    // Process results
    let mut labels = Vec::new();
    let mut values = Vec::new();
    let mut summary = HashMap::new();

    for row in rows {
        if let Some(_group_col) = &query.group_by {
            labels.push(row.try_get::<String, _>(0).unwrap_or_default());
            values.push(row.try_get::<f64, _>(1).unwrap_or(0.0));
        } else {
            values.push(row.try_get::<f64, _>(0).unwrap_or(0.0));
        }
    }

    // Calculate summary statistics
    if !values.is_empty() {
        summary.insert("total".to_string(), values.iter().sum());
        summary.insert("average".to_string(), values.iter().sum::<f64>() / values.len() as f64);
        summary.insert("min".to_string(), values.iter().cloned().fold(f64::INFINITY, f64::min));
        summary.insert("max".to_string(), values.iter().cloned().fold(f64::NEG_INFINITY, f64::max));
    }

    Ok(AnalyticsResult {
        labels: if labels.is_empty() { vec!["Total".to_string()] } else { labels },
        datasets: vec![Dataset {
            name: query.metric.clone(),
            data: values,
            metadata: None,
        }],
        summary,
    })
}

/// Get revenue analytics with drill-down
#[tauri::command]
pub async fn get_revenue_analytics(
    time_range: String,
    group_by: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<AnalyticsResult, String> {
    let db = state.db.lock().await;
    
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let time_filter = match time_range.as_str() {
        "day" => "date(created_at) = date('now')",
        "week" => "created_at >= date('now', '-7 days')",
        "month" => "created_at >= date('now', '-1 month')",
        "quarter" => "created_at >= date('now', '-3 months')",
        "year" => "created_at >= date('now', '-1 year')",
        _ => "1=1",
    };

    let group_clause = group_by.as_ref().map(|g| format!("GROUP BY {}", g)).unwrap_or_default();

    let query = format!(
        r#"
        SELECT 
            COALESCE({}, 'Total') as label,
            SUM(amount) as revenue
        FROM invoices
        WHERE status = 'paid' AND {}
        {}
        ORDER BY revenue DESC
        LIMIT 50
        "#,
        group_by.as_ref().unwrap_or(&"'Total'".to_string()),
        time_filter,
        group_clause
    );

    let rows = sqlx::query(&query)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch revenue: {}", e))?;

    let mut labels = Vec::new();
    let mut data = Vec::new();
    let mut total_revenue = 0.0;

    for row in rows {
        labels.push(row.try_get::<String, _>(0).unwrap_or_default());
        let amount = row.try_get::<f64, _>(1).unwrap_or(0.0);
        data.push(amount);
        total_revenue += amount;
    }

    let mut summary = HashMap::new();
    summary.insert("total_revenue".to_string(), total_revenue);
    summary.insert("average_per_group".to_string(), total_revenue / data.len() as f64);

    Ok(AnalyticsResult {
        labels,
        datasets: vec![Dataset {
            name: "Revenue".to_string(),
            data,
            metadata: None,
        }],
        summary,
    })
}

/// Get expense analytics by category
#[tauri::command]
pub async fn get_expense_analytics(
    time_range: String,
    department_id: Option<String>,
    token: String,
    state: State<'_, AppState>,
) -> Result<AnalyticsResult, String> {
    let db = state.db.lock().await;
    
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let time_filter = match time_range.as_str() {
        "month" => "expense_date >= date('now', '-1 month')",
        "quarter" => "expense_date >= date('now', '-3 months')",
        "year" => "expense_date >= date('now', '-1 year')",
        _ => "1=1",
    };

    let dept_filter = department_id
        .as_ref()
        .map(|d| format!("AND department_id = '{}'", d))
        .unwrap_or_default();

    let query = format!(
        r#"
        SELECT 
            category,
            SUM(amount) as total_amount,
            COUNT(*) as count
        FROM expense_reports
        WHERE status = 'approved' AND {}  {}
        GROUP BY category
        ORDER BY total_amount DESC
        "#,
        time_filter, dept_filter
    );

    let rows = sqlx::query(&query)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch expenses: {}", e))?;

    let mut labels = Vec::new();
    let mut amounts = Vec::new();
    let mut counts = Vec::new();
    let mut total = 0.0;

    for row in rows {
        labels.push(row.try_get::<String, _>(0).unwrap_or_default());
        let amount = row.try_get::<f64, _>(1).unwrap_or(0.0);
        amounts.push(amount);
        counts.push(row.try_get::<i64, _>(2).unwrap_or(0) as f64);
        total += amount;
    }

    let mut summary = HashMap::new();
    summary.insert("total_expenses".to_string(), total);
    summary.insert("total_count".to_string(), counts.iter().sum());

    Ok(AnalyticsResult {
        labels,
        datasets: vec![
            Dataset {
                name: "Amount".to_string(),
                data: amounts,
                metadata: None,
            },
            Dataset {
                name: "Count".to_string(),
                data: counts,
                metadata: None,
            },
        ],
        summary,
    })
}

/// Get headcount analytics by department
#[tauri::command]
pub async fn get_headcount_analytics(
    _time_range: String,
    token: String,
    state: State<'_, AppState>,
) -> Result<AnalyticsResult, String> {
    let db = state.db.lock().await;
    
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    let query = r#"
        SELECT 
            d.name as department,
            COUNT(DISTINCT er.user_id) as headcount
        FROM employee_records er
        JOIN departments d ON er.department_id = d.id
        WHERE er.status = 'active'
        GROUP BY d.name
        ORDER BY headcount DESC
    "#;

    let rows = sqlx::query(query)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch headcount: {}", e))?;

    let mut labels = Vec::new();
    let mut data = Vec::new();
    let total_headcount: f64 = rows.iter().map(|r| r.try_get::<i64, _>(1).unwrap_or(0) as f64).sum();

    for row in rows {
        labels.push(row.try_get::<String, _>(0).unwrap_or_default());
        data.push(row.try_get::<i64, _>(1).unwrap_or(0) as f64);
    }

    let mut summary = HashMap::new();
    summary.insert("total_headcount".to_string(), total_headcount);
    summary.insert("departments".to_string(), labels.len() as f64);

    Ok(AnalyticsResult {
        labels,
        datasets: vec![Dataset {
            name: "Headcount".to_string(),
            data,
            metadata: None,
        }],
        summary,
    })
}

/// Drill down into specific metric
#[tauri::command]
pub async fn drill_down_analytics(
    request: DrillDownRequest,
    token: String,
    state: State<'_, AppState>,
) -> Result<AnalyticsResult, String> {
    let db = state.db.lock().await;
    
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Example: Drilling down from department to employee level
    if request.dimension == "department" && request.sub_dimension.as_deref() == Some("employee") {
        let query = format!(
            r#"
            SELECT 
                u.full_name,
                COUNT(DISTINCT er.id) as activity_count
            FROM employee_records er
            JOIN users u ON er.user_id = u.id
            JOIN departments d ON er.department_id = d.id
            WHERE d.name = ? AND er.status = 'active'
            GROUP BY u.full_name
            ORDER BY activity_count DESC
            LIMIT 20
            "#
        );

        let rows = sqlx::query(&query)
            .bind(&request.value)
            .fetch_all(&db.pool)
            .await
            .map_err(|e| format!("Drill-down query failed: {}", e))?;

        let mut labels = Vec::new();
        let mut data = Vec::new();

        for row in rows {
            labels.push(row.try_get::<String, _>(0).unwrap_or_default());
            data.push(row.try_get::<i64, _>(1).unwrap_or(0) as f64);
        }

        return Ok(AnalyticsResult {
            labels,
            datasets: vec![Dataset {
                name: "Activity Count".to_string(),
                data,
                metadata: None,
            }],
            summary: HashMap::new(),
        });
    }

    Err("Drill-down dimension not supported".to_string())
}

/// Predict future trend using linear regression
#[tauri::command]
pub async fn predict_trend(
    metric: String,
    periods: i32,
    token: String,
    state: State<'_, AppState>,
) -> Result<TrendForecast, String> {
    let db = state.db.lock().await;
    
    validate_session(&token, &db.pool)
        .await
        .map_err(|e| e.to_string())?;

    // Get historical data
    let historical_query = match metric.as_str() {
        "revenue" => r#"
            SELECT 
                strftime('%Y-%m', created_at) as month,
                SUM(amount) as value
            FROM invoices
            WHERE status = 'paid' AND created_at >= date('now', '-12 months')
            GROUP BY month
            ORDER BY month
        "#,
        "expenses" => r#"
            SELECT 
                strftime('%Y-%m', expense_date) as month,
                SUM(amount) as value
            FROM expense_reports
            WHERE status = 'approved' AND expense_date >= date('now', '-12 months')
            GROUP BY month
            ORDER BY month
        "#,
        _ => return Err("Unsupported metric for prediction".to_string()),
    };

    let rows = sqlx::query(historical_query)
        .fetch_all(&db.pool)
        .await
        .map_err(|e| format!("Failed to fetch historical data: {}", e))?;

    let historical: Vec<f64> = rows
        .iter()
        .map(|r| r.try_get::<f64, _>(1).unwrap_or(0.0))
        .collect();

    if historical.len() < 3 {
        return Err("Insufficient historical data for prediction".to_string());
    }

    // Simple linear regression
    let n = historical.len() as f64;
    let indices: Vec<f64> = (0..historical.len()).map(|i| i as f64).collect();
    
    let mean_x: f64 = indices.iter().sum::<f64>() / n;
    let mean_y: f64 = historical.iter().sum::<f64>() / n;
    
    let mut numerator = 0.0;
    let mut denominator = 0.0;
    
    for i in 0..historical.len() {
        numerator += (indices[i] - mean_x) * (historical[i] - mean_y);
        denominator += (indices[i] - mean_x).powi(2);
    }
    
    let slope = numerator / denominator;
    let intercept = mean_y - slope * mean_x;
    
    // Generate forecast
    let forecast: Vec<f64> = (historical.len()..(historical.len() + periods as usize))
        .map(|i| slope * i as f64 + intercept)
        .collect();

    // Determine trend
    let trend = if slope > 0.05 {
        "increasing"
    } else if slope < -0.05 {
        "decreasing"
    } else {
        "stable"
    };

    // Calculate simple accuracy (R²)
    let predictions: Vec<f64> = indices
        .iter()
        .map(|&x| slope * x + intercept)
        .collect();
    
    let ss_res: f64 = historical
        .iter()
        .zip(predictions.iter())
        .map(|(y, pred)| (y - pred).powi(2))
        .sum();
    
    let ss_tot: f64 = historical
        .iter()
        .map(|y| (y - mean_y).powi(2))
        .sum();
    
    let accuracy = if ss_tot > 0.0 {
        1.0 - (ss_res / ss_tot)
    } else {
        0.0
    };

    Ok(TrendForecast {
        historical,
        forecast,
        confidence_interval: None, // TODO: Calculate confidence interval
        trend: trend.to_string(),
        accuracy: (accuracy * 100.0).max(0.0).min(100.0),
    })
}

/// Helper function to build SQL query from analytics query
fn build_analytics_query(query: &AnalyticsQuery) -> String {
    let aggregation = match query.aggregation.as_str() {
        "sum" => "SUM",
        "avg" => "AVG",
        "count" => "COUNT",
        "min" => "MIN",
        "max" => "MAX",
        _ => "SUM",
    };

    let group_clause = query
        .group_by
        .as_ref()
        .map(|g| format!("GROUP BY {}", g))
        .unwrap_or_default();

    format!(
        "SELECT {}{}, {}({}) as value FROM {} WHERE 1=1 {} LIMIT {}",
        query.group_by.as_ref().unwrap_or(&String::new()),
        if query.group_by.is_some() { "," } else { "" },
        aggregation,
        query.metric,
        "analytics_data", // Placeholder table
        group_clause,
        query.limit.unwrap_or(100)
    )
}
