use std::collections::HashMap;
use std::sync::Arc;
use std::time::{Duration, Instant};
use tokio::sync::RwLock;
use serde::{Deserialize, Serialize};

/// Time-to-live for cache entries
pub const DEFAULT_TTL: Duration = Duration::from_secs(300); // 5 minutes
pub const SHORT_TTL: Duration = Duration::from_secs(60); // 1 minute
pub const LONG_TTL: Duration = Duration::from_secs(3600); // 1 hour

/// Cache entry with expiration
#[derive(Clone, Debug)]
struct CacheEntry<T> {
    value: T,
    expires_at: Instant,
}

impl<T> CacheEntry<T> {
    fn new(value: T, ttl: Duration) -> Self {
        Self {
            value,
            expires_at: Instant::now() + ttl,
        }
    }
    
    fn is_expired(&self) -> bool {
        Instant::now() > self.expires_at
    }
}

/// In-memory cache with TTL support
pub struct Cache<T> {
    entries: Arc<RwLock<HashMap<String, CacheEntry<T>>>>,
}

impl<T: Clone> Cache<T> {
    pub fn new() -> Self {
        Self {
            entries: Arc::new(RwLock::new(HashMap::new())),
        }
    }
    
    /// Get value from cache
    pub async fn get(&self, key: &str) -> Option<T> {
        let entries = self.entries.read().await;
        
        if let Some(entry) = entries.get(key) {
            if !entry.is_expired() {
                return Some(entry.value.clone());
            }
        }
        
        None
    }
    
    /// Set value in cache with default TTL
    pub async fn set(&self, key: String, value: T) {
        self.set_with_ttl(key, value, DEFAULT_TTL).await;
    }
    
    /// Set value in cache with custom TTL
    pub async fn set_with_ttl(&self, key: String, value: T, ttl: Duration) {
        let mut entries = self.entries.write().await;
        entries.insert(key, CacheEntry::new(value, ttl));
    }
    
    /// Remove value from cache
    pub async fn remove(&self, key: &str) {
        let mut entries = self.entries.write().await;
        entries.remove(key);
    }
    
    /// Clear all cache entries
    pub async fn clear(&self) {
        let mut entries = self.entries.write().await;
        entries.clear();
    }
    
    /// Remove expired entries
    pub async fn cleanup(&self) {
        let mut entries = self.entries.write().await;
        entries.retain(|_, entry| !entry.is_expired());
    }
    
    /// Get cache size
    pub async fn len(&self) -> usize {
        let entries = self.entries.read().await;
        entries.len()
    }
    
    /// Check if cache is empty
    pub async fn is_empty(&self) -> bool {
        let entries = self.entries.read().await;
        entries.is_empty()
    }
}

impl<T: Clone> Default for Cache<T> {
    fn default() -> Self {
        Self::new()
    }
}

/// Global cache manager for different data types
pub struct CacheManager {
    /// Cache for roles (long TTL - rarely changes)
    pub roles: Cache<Vec<Role>>,
    
    /// Cache for permissions (long TTL - rarely changes)
    pub permissions: Cache<Vec<Permission>>,
    
    /// Cache for departments (long TTL - rarely changes)
    pub departments: Cache<Vec<Department>>,
    
    /// Cache for user permissions (medium TTL - changes occasionally)
    pub user_permissions: Cache<Vec<String>>,
    
    /// Cache for dashboard statistics (short TTL - changes frequently)
    pub dashboard_stats: Cache<serde_json::Value>,
    
    /// Generic cache for query results
    pub query_results: Cache<serde_json::Value>,
}

impl CacheManager {
    pub fn new() -> Self {
        Self {
            roles: Cache::new(),
            permissions: Cache::new(),
            departments: Cache::new(),
            user_permissions: Cache::new(),
            dashboard_stats: Cache::new(),
            query_results: Cache::new(),
        }
    }
    
    /// Run periodic cleanup (call every 5-10 minutes)
    pub async fn cleanup_all(&self) {
        tokio::join!(
            self.roles.cleanup(),
            self.permissions.cleanup(),
            self.departments.cleanup(),
            self.user_permissions.cleanup(),
            self.dashboard_stats.cleanup(),
            self.query_results.cleanup(),
        );
    }
    
    /// Clear all caches (call after significant data changes)
    pub async fn clear_all(&self) {
        tokio::join!(
            self.roles.clear(),
            self.permissions.clear(),
            self.departments.clear(),
            self.user_permissions.clear(),
            self.dashboard_stats.clear(),
            self.query_results.clear(),
        );
    }
    
    /// Invalidate user-specific caches
    pub async fn invalidate_user(&self, user_id: &str) {
        self.user_permissions.remove(&format!("user:{}", user_id)).await;
        self.dashboard_stats.remove(&format!("dashboard:{}", user_id)).await;
    }
    
    /// Invalidate department caches
    pub async fn invalidate_department(&self, department_id: &str) {
        self.departments.clear().await;
        self.dashboard_stats.remove(&format!("dept:{}", department_id)).await;
    }
}

impl Default for CacheManager {
    fn default() -> Self {
        Self::new()
    }
}

/// Simplified types for cache (actual types from modules)
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Role {
    pub id: String,
    pub name: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Permission {
    pub id: String,
    pub resource: String,
    pub action: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Department {
    pub id: String,
    pub name: String,
}

/// Cache key builder utilities
pub mod keys {
    pub fn roles_all() -> String {
        "roles:all".to_string()
    }
    
    pub fn permissions_all() -> String {
        "permissions:all".to_string()
    }
    
    pub fn departments_all() -> String {
        "departments:all".to_string()
    }
    
    pub fn user_permissions(user_id: &str) -> String {
        format!("user:{}:permissions", user_id)
    }
    
    pub fn user_roles(user_id: &str) -> String {
        format!("user:{}:roles", user_id)
    }
    
    pub fn dashboard_stats(user_id: &str) -> String {
        format!("dashboard:{}:stats", user_id)
    }
    
    pub fn department_budget(dept_id: &str, fiscal_year: &str) -> String {
        format!("budget:{}:{}", dept_id, fiscal_year)
    }
    
    pub fn query_result(query_name: &str, params: &str) -> String {
        format!("query:{}:{}", query_name, params)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    
    #[tokio::test]
    async fn test_cache_basic() {
        let cache: Cache<String> = Cache::new();
        
        cache.set("key1".to_string(), "value1".to_string()).await;
        
        assert_eq!(cache.get("key1").await, Some("value1".to_string()));
        assert_eq!(cache.get("key2").await, None);
        
        cache.remove("key1").await;
        assert_eq!(cache.get("key1").await, None);
    }
    
    #[tokio::test]
    async fn test_cache_expiration() {
        let cache: Cache<String> = Cache::new();
        
        cache.set_with_ttl(
            "key1".to_string(),
            "value1".to_string(),
            Duration::from_millis(50)
        ).await;
        
        assert_eq!(cache.get("key1").await, Some("value1".to_string()));
        
        tokio::time::sleep(Duration::from_millis(100)).await;
        
        assert_eq!(cache.get("key1").await, None);
    }
    
    #[tokio::test]
    async fn test_cache_cleanup() {
        let cache: Cache<String> = Cache::new();
        
        cache.set_with_ttl(
            "key1".to_string(),
            "value1".to_string(),
            Duration::from_millis(50)
        ).await;
        cache.set("key2".to_string(), "value2".to_string()).await;
        
        assert_eq!(cache.len().await, 2);
        
        tokio::time::sleep(Duration::from_millis(100)).await;
        cache.cleanup().await;
        
        assert_eq!(cache.len().await, 1);
        assert_eq!(cache.get("key2").await, Some("value2".to_string()));
    }
}
