use serde::{Deserialize, Serialize};

/// Pagination parameters for list queries
#[derive(Debug, Clone, Deserialize)]
pub struct PaginationParams {
    /// Page number (1-based)
    #[serde(default = "default_page")]
    pub page: i64,
    
    /// Number of items per page
    #[serde(default = "default_page_size")]
    pub page_size: i64,
    
    /// Optional sort field
    pub sort_by: Option<String>,
    
    /// Sort direction (asc or desc)
    #[serde(default = "default_sort_order")]
    pub sort_order: String,
}

fn default_page() -> i64 {
    1
}

fn default_page_size() -> i64 {
    50
}

fn default_sort_order() -> String {
    "desc".to_string()
}

impl Default for PaginationParams {
    fn default() -> Self {
        Self {
            page: 1,
            page_size: 50,
            sort_by: None,
            sort_order: "desc".to_string(),
        }
    }
}

impl PaginationParams {
    /// Calculate SQL LIMIT value
    pub fn limit(&self) -> i64 {
        self.page_size.min(100).max(1) // Cap at 100, minimum 1
    }
    
    /// Calculate SQL OFFSET value
    pub fn offset(&self) -> i64 {
        (self.page.max(1) - 1) * self.limit()
    }
    
    /// Get ORDER BY clause
    pub fn order_clause(&self, default_field: &str) -> String {
        let field = self.sort_by.as_deref().unwrap_or(default_field);
        let order = if self.sort_order.to_lowercase() == "asc" {
            "ASC"
        } else {
            "DESC"
        };
        format!("{} {}", field, order)
    }
}

/// Paginated response wrapper
#[derive(Debug, Serialize)]
pub struct PaginatedResponse<T> {
    /// The data items for this page
    pub data: Vec<T>,
    
    /// Current page number (1-based)
    pub page: i64,
    
    /// Number of items per page
    pub page_size: i64,
    
    /// Total number of items
    pub total: i64,
    
    /// Total number of pages
    pub total_pages: i64,
    
    /// Whether there is a next page
    pub has_next: bool,
    
    /// Whether there is a previous page
    pub has_previous: bool,
}

impl<T> PaginatedResponse<T> {
    pub fn new(data: Vec<T>, params: &PaginationParams, total: i64) -> Self {
        let total_pages = (total as f64 / params.limit() as f64).ceil() as i64;
        let has_next = params.page < total_pages;
        let has_previous = params.page > 1;
        
        Self {
            data,
            page: params.page,
            page_size: params.limit(),
            total,
            total_pages,
            has_next,
            has_previous,
        }
    }
}

/// Query builder helper for pagination
pub struct PaginatedQuery {
    base_query: String,
    count_query: String,
    params: PaginationParams,
}

impl PaginatedQuery {
    /// Create a new paginated query
    /// 
    /// # Arguments
    /// * `base_query` - The base SELECT query without ORDER BY, LIMIT, OFFSET
    /// * `default_sort` - Default field to sort by (e.g., "created_at")
    pub fn new(base_query: &str, _default_sort: &str, params: PaginationParams) -> Self {
        // Build count query by replacing SELECT columns with COUNT(*)
        let count_query = if let Some(from_pos) = base_query.to_lowercase().find(" from ") {
            format!("SELECT COUNT(*) as total {}", &base_query[from_pos..])
        } else {
            format!("SELECT COUNT(*) as total FROM ({})", base_query)
        };
        
        Self {
            base_query: base_query.to_string(),
            count_query,
            params,
        }
    }
    
    /// Get the full query with pagination
    pub fn query(&self) -> String {
        format!(
            "{} ORDER BY {} LIMIT {} OFFSET {}",
            self.base_query,
            self.params.order_clause("created_at"),
            self.params.limit(),
            self.params.offset()
        )
    }
    
    /// Get the count query
    pub fn count_query(&self) -> &str {
        &self.count_query
    }
    
    /// Get pagination parameters
    pub fn params(&self) -> &PaginationParams {
        &self.params
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_pagination_params() {
        let params = PaginationParams {
            page: 2,
            page_size: 25,
            sort_by: Some("name".to_string()),
            sort_order: "asc".to_string(),
        };
        
        assert_eq!(params.limit(), 25);
        assert_eq!(params.offset(), 25); // (2-1) * 25
        assert_eq!(params.order_clause("created_at"), "name ASC");
    }
    
    #[test]
    fn test_pagination_limits() {
        let params = PaginationParams {
            page: 1,
            page_size: 150, // Should be capped at 100
            sort_by: None,
            sort_order: "desc".to_string(),
        };
        
        assert_eq!(params.limit(), 100);
    }
    
    #[test]
    fn test_paginated_response() {
        let params = PaginationParams {
            page: 2,
            page_size: 10,
            sort_by: None,
            sort_order: "desc".to_string(),
        };
        
        let data = vec![1, 2, 3, 4, 5];
        let response = PaginatedResponse::new(data, &params, 25);
        
        assert_eq!(response.page, 2);
        assert_eq!(response.total, 25);
        assert_eq!(response.total_pages, 3);
        assert!(response.has_next);
        assert!(response.has_previous);
    }
    
    #[test]
    fn test_paginated_query() {
        let params = PaginationParams {
            page: 1,
            page_size: 10,
            sort_by: Some("name".to_string()),
            sort_order: "asc".to_string(),
        };
        
        let query = PaginatedQuery::new(
            "SELECT * FROM users WHERE status = 'active'",
            "created_at",
            params
        );
        
        assert!(query.query().contains("ORDER BY name ASC"));
        assert!(query.query().contains("LIMIT 10"));
        assert!(query.query().contains("OFFSET 0"));
    }
}
