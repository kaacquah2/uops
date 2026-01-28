// Security Hardening Module
// Rate limiting, input validation, CSRF protection, XSS prevention

use dashmap::DashMap;
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use std::time::{Duration, Instant};
use lazy_static::lazy_static;
use regex::Regex;

// ============================================
// RATE LIMITING
// ============================================

#[derive(Debug, Clone)]
pub struct RateLimitBucket {
    pub attempts: u32,
    pub window_start: Instant,
    pub locked_until: Option<Instant>,
}

impl RateLimitBucket {
    pub fn new() -> Self {
        Self {
            attempts: 0,
            window_start: Instant::now(),
            locked_until: None,
        }
    }

    pub fn is_locked(&self) -> bool {
        if let Some(locked_until) = self.locked_until {
            Instant::now() < locked_until
        } else {
            false
        }
    }

    pub fn reset_if_expired(&mut self, window_duration: Duration) {
        if self.window_start.elapsed() > window_duration {
            self.attempts = 0;
            self.window_start = Instant::now();
            self.locked_until = None;
        }
    }

    pub fn increment(&mut self) {
        self.attempts += 1;
    }

    pub fn lock(&mut self, duration: Duration) {
        self.locked_until = Some(Instant::now() + duration);
    }
}

lazy_static! {
    // Login rate limiter: 5 attempts per minute per email
    pub static ref LOGIN_LIMITER: Arc<DashMap<String, RateLimitBucket>> = Arc::new(DashMap::new());
    
    // API rate limiter: 100 requests per minute per user
    pub static ref API_LIMITER: Arc<DashMap<String, RateLimitBucket>> = Arc::new(DashMap::new());
    
    // Password reset limiter: 3 attempts per hour per email
    pub static ref RESET_LIMITER: Arc<DashMap<String, RateLimitBucket>> = Arc::new(DashMap::new());
}

pub fn check_login_rate_limit(email: &str) -> Result<(), String> {
    check_rate_limit(
        &LOGIN_LIMITER,
        email,
        5,                              // max_attempts
        Duration::from_secs(60),        // window (1 minute)
        Duration::from_secs(300),       // lockout (5 minutes after 5 failed attempts)
    )
}

pub fn check_api_rate_limit(user_id: &str) -> Result<(), String> {
    check_rate_limit(
        &API_LIMITER,
        user_id,
        100,                            // max_attempts
        Duration::from_secs(60),        // window (1 minute)
        Duration::from_secs(60),        // lockout (1 minute cooldown)
    )
}

pub fn check_password_reset_rate_limit(email: &str) -> Result<(), String> {
    check_rate_limit(
        &RESET_LIMITER,
        email,
        3,                              // max_attempts
        Duration::from_secs(3600),      // window (1 hour)
        Duration::from_secs(3600),      // lockout (1 hour)
    )
}

fn check_rate_limit(
    limiter: &DashMap<String, RateLimitBucket>,
    key: &str,
    max_attempts: u32,
    window_duration: Duration,
    lockout_duration: Duration,
) -> Result<(), String> {
    let mut bucket = limiter.entry(key.to_string()).or_insert_with(RateLimitBucket::new);

    // Check if currently locked
    if bucket.is_locked() {
        let remaining = bucket.locked_until.unwrap().duration_since(Instant::now());
        return Err(format!(
            "Rate limit exceeded. Try again in {} seconds.",
            remaining.as_secs()
        ));
    }

    // Reset if window expired
    bucket.reset_if_expired(window_duration);

    // Check attempts
    if bucket.attempts >= max_attempts {
        bucket.lock(lockout_duration);
        return Err(format!(
            "Rate limit exceeded. Too many attempts. Locked for {} seconds.",
            lockout_duration.as_secs()
        ));
    }

    // Increment attempts
    bucket.increment();

    Ok(())
}

pub fn reset_rate_limit(limiter: &DashMap<String, RateLimitBucket>, key: &str) {
    limiter.remove(key);
}

// ============================================
// SESSION TOKEN GENERATION
// ============================================

use rand::Rng;

/// Generate cryptographically secure session token
pub fn generate_session_token() -> String {
    let mut rng = rand::thread_rng();
    let random_bytes: [u8; 32] = rng.gen();
    hex::encode(random_bytes) // 64-character hex string
}

/// Generate CSRF token
pub fn generate_csrf_token() -> String {
    let mut rng = rand::thread_rng();
    let random_bytes: [u8; 32] = rng.gen();
    use base64::{Engine as _, engine::general_purpose};
    general_purpose::STANDARD.encode(random_bytes)
}

// ============================================
// INPUT VALIDATION & SANITIZATION
// ============================================

lazy_static! {
    static ref EMAIL_REGEX: Regex = Regex::new(
        r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
    ).unwrap();
    
    static ref SQL_INJECTION_PATTERNS: Vec<Regex> = vec![
        Regex::new(r"(?i)(union|select|insert|update|delete|drop|create|alter|exec|execute|script|javascript)").unwrap(),
        Regex::new(r#"['";\\]"#).unwrap(),
        Regex::new(r"--").unwrap(),
        Regex::new(r"/\*|\*/").unwrap(),
    ];
    
    static ref XSS_PATTERNS: Vec<Regex> = vec![
        Regex::new(r"(?i)<script[^>]*>.*?</script>").unwrap(),
        Regex::new(r"(?i)javascript:").unwrap(),
        Regex::new(r"(?i)on\w+\s*=").unwrap(),
        Regex::new(r"(?i)<iframe").unwrap(),
    ];
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ValidationError {
    pub field: String,
    pub message: String,
}

pub fn validate_email(email: &str) -> Result<(), ValidationError> {
    if email.is_empty() {
        return Err(ValidationError {
            field: "email".to_string(),
            message: "Email cannot be empty".to_string(),
        });
    }

    if email.len() > 254 {
        return Err(ValidationError {
            field: "email".to_string(),
            message: "Email too long (max 254 characters)".to_string(),
        });
    }

    if !EMAIL_REGEX.is_match(email) {
        return Err(ValidationError {
            field: "email".to_string(),
            message: "Invalid email format".to_string(),
        });
    }

    Ok(())
}

pub fn validate_password(password: &str) -> Result<(), ValidationError> {
    if password.len() < 8 {
        return Err(ValidationError {
            field: "password".to_string(),
            message: "Password must be at least 8 characters".to_string(),
        });
    }

    if password.len() > 128 {
        return Err(ValidationError {
            field: "password".to_string(),
            message: "Password too long (max 128 characters)".to_string(),
        });
    }

    // Check for at least one uppercase, one lowercase, one digit
    let has_uppercase = password.chars().any(|c| c.is_uppercase());
    let has_lowercase = password.chars().any(|c| c.is_lowercase());
    let has_digit = password.chars().any(|c| c.is_numeric());

    if !has_uppercase || !has_lowercase || !has_digit {
        return Err(ValidationError {
            field: "password".to_string(),
            message: "Password must contain uppercase, lowercase, and digit".to_string(),
        });
    }

    Ok(())
}

pub fn sanitize_string(input: &str) -> String {
    // Remove control characters
    let mut sanitized: String = input
        .chars()
        .filter(|c| !c.is_control() || *c == '\n' || *c == '\t')
        .collect();

    // Trim whitespace
    sanitized = sanitized.trim().to_string();

    // Limit length
    if sanitized.len() > 10000 {
        sanitized.truncate(10000);
    }

    sanitized
}

pub fn sanitize_html(input: &str) -> String {
    let mut result = input.to_string();
    result = result.replace('&', "&amp;");
    result = result.replace('<', "&lt;");
    result = result.replace('>', "&gt;");
    result = result.replace('"', "&quot;");
    result = result.replace('\'', "&#x27;");
    result
}

pub fn detect_sql_injection(input: &str) -> bool {
    SQL_INJECTION_PATTERNS.iter().any(|pattern| pattern.is_match(input))
}

pub fn detect_xss(input: &str) -> bool {
    XSS_PATTERNS.iter().any(|pattern| pattern.is_match(input))
}

pub fn validate_and_sanitize_input(input: &str, field_name: &str) -> Result<String, ValidationError> {
    if input.is_empty() {
        return Err(ValidationError {
            field: field_name.to_string(),
            message: format!("{} cannot be empty", field_name),
        });
    }

    // Check for SQL injection
    if detect_sql_injection(input) {
        return Err(ValidationError {
            field: field_name.to_string(),
            message: format!("{} contains invalid characters", field_name),
        });
    }

    // Check for XSS
    if detect_xss(input) {
        return Err(ValidationError {
            field: field_name.to_string(),
            message: format!("{} contains invalid HTML/script", field_name),
        });
    }

    // Sanitize
    Ok(sanitize_string(input))
}

// ============================================
// DATA MASKING
// ============================================

pub fn mask_email(email: &str) -> String {
    let parts: Vec<&str> = email.split('@').collect();
    if parts.len() == 2 {
        let username = parts[0];
        let domain = parts[1];
        if username.len() > 2 {
            format!("{}***@{}", &username[..2], domain)
        } else {
            format!("***@{}", domain)
        }
    } else {
        "***@***".to_string()
    }
}

pub fn mask_phone(phone: &str) -> String {
    let digits: String = phone.chars().filter(|c| c.is_numeric()).collect();
    if digits.len() >= 4 {
        format!("***-***-{}", &digits[digits.len() - 4..])
    } else {
        "***-***-****".to_string()
    }
}

pub fn mask_credit_card(card: &str) -> String {
    let digits: String = card.chars().filter(|c| c.is_numeric()).collect();
    if digits.len() >= 4 {
        format!("****-****-****-{}", &digits[digits.len() - 4..])
    } else {
        "****-****-****-****".to_string()
    }
}

pub fn mask_ssn(ssn: &str) -> String {
    let digits: String = ssn.chars().filter(|c| c.is_numeric()).collect();
    if digits.len() >= 4 {
        format!("***-**-{}", &digits[digits.len() - 4..])
    } else {
        "***-**-****".to_string()
    }
}

// ============================================
// SECURITY MONITORING
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SecurityEvent {
    pub event_type: String,
    pub severity: String,
    pub user_id: Option<String>,
    pub ip_address: Option<String>,
    pub details: String,
    pub timestamp: String,
}

lazy_static! {
    pub static ref SECURITY_EVENTS: Arc<DashMap<String, Vec<SecurityEvent>>> = Arc::new(DashMap::new());
}

pub fn log_security_event(
    event_type: &str,
    severity: &str,
    user_id: Option<&str>,
    ip_address: Option<&str>,
    details: &str,
) {
    let event = SecurityEvent {
        event_type: event_type.to_string(),
        severity: severity.to_string(),
        user_id: user_id.map(|s| s.to_string()),
        ip_address: ip_address.map(|s| s.to_string()),
        details: details.to_string(),
        timestamp: chrono::Utc::now().to_rfc3339(),
    };

    let key = format!("{}_{}", event_type, severity);
    SECURITY_EVENTS.entry(key).or_insert_with(Vec::new).push(event);

    // Keep only last 1000 events per type
    let mut entry = SECURITY_EVENTS.get_mut(&format!("{}_{}", event_type, severity)).unwrap();
    if entry.len() > 1000 {
        entry.drain(0..100); // Remove oldest 100
    }
}

pub fn get_security_events(event_type: Option<&str>, severity: Option<&str>) -> Vec<SecurityEvent> {
    let mut events = Vec::new();

    for entry in SECURITY_EVENTS.iter() {
        let (key, event_list) = entry.pair();
        
        // Filter by type and severity if specified
        let matches = match (event_type, severity) {
            (Some(et), Some(sev)) => key == &format!("{}_{}", et, sev),
            (Some(et), None) => key.starts_with(&format!("{}_", et)),
            (None, Some(sev)) => key.ends_with(&format!("_{}", sev)),
            (None, None) => true,
        };

        if matches {
            events.extend(event_list.clone());
        }
    }

    // Sort by timestamp descending
    events.sort_by(|a, b| b.timestamp.cmp(&a.timestamp));
    events
}

// ============================================
// CSRF PROTECTION
// ============================================


lazy_static! {
    pub static ref CSRF_TOKENS: Arc<DashMap<String, String>> = Arc::new(DashMap::new());
}

pub fn generate_and_store_csrf_token(session_id: &str) -> String {
    let token = generate_csrf_token();
    CSRF_TOKENS.insert(session_id.to_string(), token.clone());
    token
}

pub fn validate_csrf_token(session_id: &str, token: &str) -> Result<(), String> {
    if let Some(stored_token) = CSRF_TOKENS.get(session_id) {
        if stored_token.value() == token {
            Ok(())
        } else {
            Err("Invalid CSRF token".to_string())
        }
    } else {
        Err("CSRF token not found for session".to_string())
    }
}

pub fn remove_csrf_token(session_id: &str) {
    CSRF_TOKENS.remove(session_id);
}

// ============================================
// PASSWORD STRENGTH CHECKER
// ============================================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PasswordStrength {
    pub score: u8,          // 0-5
    pub feedback: Vec<String>,
}

pub fn check_password_strength(password: &str) -> PasswordStrength {
    let mut score = 0u8;
    let mut feedback = Vec::new();

    // Length check
    if password.len() >= 8 {
        score += 1;
    } else {
        feedback.push("Password should be at least 8 characters".to_string());
    }

    if password.len() >= 12 {
        score += 1;
    }

    // Character variety
    if password.chars().any(|c| c.is_lowercase()) {
        score += 1;
    } else {
        feedback.push("Add lowercase letters".to_string());
    }

    if password.chars().any(|c| c.is_uppercase()) {
        score += 1;
    } else {
        feedback.push("Add uppercase letters".to_string());
    }

    if password.chars().any(|c| c.is_numeric()) {
        score += 1;
    } else {
        feedback.push("Add numbers".to_string());
    }

    if password.chars().any(|c| !c.is_alphanumeric()) {
        score += 1;
    } else {
        feedback.push("Add special characters (!@#$%^&*)".to_string());
    }

    // Common passwords check (simplified)
    let common_passwords = ["password", "123456", "qwerty", "admin", "letmein"];
    if common_passwords.iter().any(|&p| password.to_lowercase().contains(p)) {
        score = score.saturating_sub(2);
        feedback.push("Avoid common passwords".to_string());
    }

    PasswordStrength {
        score: score.min(5),
        feedback,
    }
}

// ============================================
// SECURE RANDOM ID GENERATION
// ============================================

pub fn generate_secure_id(prefix: &str) -> String {
    let mut rng = rand::thread_rng();
    let random_bytes: [u8; 16] = rng.gen();
    format!("{}-{}", prefix, hex::encode(random_bytes))
}

// ============================================
// IP ADDRESS VALIDATION
// ============================================

pub fn validate_ip_address(ip: &str) -> bool {
    // Simple IPv4 validation
    let parts: Vec<&str> = ip.split('.').collect();
    if parts.len() != 4 {
        return false;
    }

    parts.iter().all(|part| {
        part.parse::<u8>().is_ok()
    })
}

// ============================================
// SAFE STRING COMPARISON (timing-safe)
// ============================================

use subtle::ConstantTimeEq;

pub fn constant_time_compare(a: &str, b: &str) -> bool {
    if a.len() != b.len() {
        return false;
    }
    
    a.as_bytes().ct_eq(b.as_bytes()).into()
}
