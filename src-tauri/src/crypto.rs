use aes_gcm::{
    aead::{Aead, KeyInit, OsRng},
    Aes256Gcm, Key, Nonce,
};
use argon2::{
    password_hash::{PasswordHash, PasswordHasher, PasswordVerifier, SaltString},
    Argon2,
};
use base64::{Engine as _, engine::general_purpose};
use rand::RngCore;
use sha2::{Digest, Sha256};

use crate::error::{AppError, AppResult};

pub struct CryptoService;

impl CryptoService {
    /// Hash a password using Argon2
    pub fn hash_password(password: &str) -> AppResult<String> {
        let salt = SaltString::generate(&mut OsRng);
        let argon2 = Argon2::default();
        let password_hash = argon2
            .hash_password(password.as_bytes(), &salt)
            .map_err(|e| AppError::Encryption(format!("Password hashing failed: {}", e)))?
            .to_string();
        Ok(password_hash)
    }

    /// Verify a password against a hash
    pub fn verify_password(password: &str, hash: &str) -> AppResult<bool> {
        let parsed_hash = PasswordHash::new(hash)
            .map_err(|e| AppError::Encryption(format!("Invalid hash format: {}", e)))?;
        let argon2 = Argon2::default();
        Ok(argon2
            .verify_password(password.as_bytes(), &parsed_hash)
            .is_ok())
    }

    /// Encrypt data using AES-256-GCM
    #[allow(dead_code)]
    pub fn encrypt(data: &[u8], key: &[u8]) -> AppResult<Vec<u8>> {
        let key = Key::<Aes256Gcm>::from_slice(key);
        let cipher = Aes256Gcm::new(key);

        let mut nonce_bytes = [0u8; 12];
        OsRng.fill_bytes(&mut nonce_bytes);
        let nonce = Nonce::from_slice(&nonce_bytes);

        let ciphertext = cipher
            .encrypt(nonce, data)
            .map_err(|e| AppError::Encryption(format!("Encryption failed: {}", e)))?;

        let mut result = nonce_bytes.to_vec();
        result.extend_from_slice(&ciphertext);
        Ok(result)
    }

    /// Decrypt data using AES-256-GCM
    #[allow(dead_code)]
    pub fn decrypt(encrypted_data: &[u8], key: &[u8]) -> AppResult<Vec<u8>> {
        if encrypted_data.len() < 12 {
            return Err(AppError::Encryption("Invalid encrypted data".to_string()));
        }

        let key = Key::<Aes256Gcm>::from_slice(key);
        let cipher = Aes256Gcm::new(key);

        let (nonce_bytes, ciphertext) = encrypted_data.split_at(12);
        let nonce = Nonce::from_slice(nonce_bytes);

        let plaintext = cipher
            .decrypt(nonce, ciphertext)
            .map_err(|e| AppError::Encryption(format!("Decryption failed: {}", e)))?;

        Ok(plaintext)
    }

    /// Derive encryption key from password
    #[allow(dead_code)]
    pub fn derive_key(password: &str, salt: &[u8]) -> AppResult<Vec<u8>> {
        let mut hasher = Sha256::new();
        hasher.update(password.as_bytes());
        hasher.update(salt);
        let result = hasher.finalize();
        Ok(result.to_vec())
    }

    /// Generate a random token
    pub fn generate_token() -> String {
        let mut token_bytes = [0u8; 32];
        OsRng.fill_bytes(&mut token_bytes);
        general_purpose::STANDARD.encode(token_bytes)
    }

    /// Generate device fingerprint
    #[allow(dead_code)]
    pub fn generate_device_fingerprint() -> String {
        let mut fingerprint = [0u8; 16];
        OsRng.fill_bytes(&mut fingerprint);
        hex::encode(fingerprint)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_password_hashing() {
        let password = "test_password_123";
        let hash = CryptoService::hash_password(password).unwrap();
        assert!(CryptoService::verify_password(password, &hash).unwrap());
        assert!(!CryptoService::verify_password("wrong_password", &hash).unwrap());
    }

    #[test]
    fn test_encryption() {
        let data = b"sensitive data";
        let key = [0u8; 32];
        let encrypted = CryptoService::encrypt(data, &key).unwrap();
        let decrypted = CryptoService::decrypt(&encrypted, &key).unwrap();
        assert_eq!(data.to_vec(), decrypted);
    }
}
