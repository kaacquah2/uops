use lettre::{
    message::{header::ContentType, Mailbox},
    transport::smtp::authentication::Credentials,
    Message, SmtpTransport, Transport,
};
use std::env;

#[derive(Debug, Clone)]
pub struct EmailConfig {
    pub smtp_host: String,
    pub smtp_port: u16,
    pub smtp_username: String,
    pub smtp_password: String,
    pub from_email: String,
    pub from_name: String,
}

impl EmailConfig {
    pub fn from_env() -> Result<Self, String> {
        Ok(EmailConfig {
            smtp_host: env::var("SMTP_HOST").unwrap_or_else(|_| "smtp.gmail.com".to_string()),
            smtp_port: env::var("SMTP_PORT")
                .ok()
                .and_then(|p| p.parse().ok())
                .unwrap_or(587),
            smtp_username: env::var("SMTP_USERNAME")
                .map_err(|_| "SMTP_USERNAME not set in environment".to_string())?,
            smtp_password: env::var("SMTP_PASSWORD")
                .map_err(|_| "SMTP_PASSWORD not set in environment".to_string())?,
            from_email: env::var("SMTP_FROM_EMAIL")
                .unwrap_or_else(|_| env::var("SMTP_USERNAME").unwrap_or_default()),
            from_name: env::var("SMTP_FROM_NAME")
                .unwrap_or_else(|_| "UOP Platform".to_string()),
        })
    }
}

pub struct EmailService {
    config: EmailConfig,
}

impl EmailService {
    pub fn new(config: EmailConfig) -> Self {
        Self { config }
    }

    pub fn from_env() -> Result<Self, String> {
        let config = EmailConfig::from_env()?;
        Ok(Self::new(config))
    }

    fn build_mailer(&self) -> Result<SmtpTransport, String> {
        let creds = Credentials::new(
            self.config.smtp_username.clone(),
            self.config.smtp_password.clone(),
        );

        let transport = SmtpTransport::starttls_relay(&self.config.smtp_host)
            .map_err(|e| format!("Failed to create SMTP transport: {}", e))?
            .port(self.config.smtp_port)
            .credentials(creds)
            .build();
        
        Ok(transport)
    }

    pub async fn send_email(
        &self,
        to_email: &str,
        to_name: Option<&str>,
        subject: &str,
        html_body: &str,
        text_body: Option<&str>,
    ) -> Result<(), String> {
        let from = format!("{} <{}>", self.config.from_name, self.config.from_email)
            .parse::<Mailbox>()
            .map_err(|e| format!("Invalid from address: {}", e))?;

        let to = if let Some(name) = to_name {
            format!("{} <{}>", name, to_email)
        } else {
            to_email.to_string()
        }
        .parse::<Mailbox>()
        .map_err(|e| format!("Invalid to address: {}", e))?;

        let email_builder = Message::builder()
            .from(from)
            .to(to)
            .subject(subject);

        let message = if let Some(text) = text_body {
            email_builder
                .multipart(
                    lettre::message::MultiPart::alternative()
                        .singlepart(
                            lettre::message::SinglePart::builder()
                                .header(ContentType::TEXT_PLAIN)
                                .body(text.to_string()),
                        )
                        .singlepart(
                            lettre::message::SinglePart::builder()
                                .header(ContentType::TEXT_HTML)
                                .body(html_body.to_string()),
                        ),
                )
                .map_err(|e| format!("Failed to build multipart message: {}", e))?
        } else {
            email_builder
                .header(ContentType::TEXT_HTML)
                .body(html_body.to_string())
                .map_err(|e| format!("Failed to build email message: {}", e))?
        };

        let mailer = self.build_mailer()?;

        tokio::task::spawn_blocking(move || {
            mailer
                .send(&message)
                .map_err(|e| format!("Failed to send email: {}", e))
        })
        .await
        .map_err(|e| format!("Email task failed: {}", e))??;

        Ok(())
    }

    // ============================================================================
    // EMAIL TEMPLATES
    // ============================================================================

    /// Send password reset approval email to user
    pub async fn send_password_reset_approved(
        &self,
        to_email: &str,
        to_name: &str,
        reset_token: &str,
    ) -> Result<(), String> {
        let subject = "Password Reset Request Approved - UOP Platform";
        
        let html_body = format!(
            r#"
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #4f46e5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .token-box {{ background-color: #e0e7ff; border: 2px solid #4f46e5; padding: 20px; margin: 20px 0; border-radius: 8px; text-align: center; }}
        .token {{ font-family: monospace; font-size: 18px; font-weight: bold; color: #4f46e5; word-break: break-all; }}
        .warning {{ background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px; margin: 20px 0; }}
        .instructions {{ background-color: #dbeafe; border-left: 4px solid #3b82f6; padding: 12px; margin: 20px 0; }}
        .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Password Reset Approved</h1>
        </div>
        <div class="content">
            <p>Hello {},</p>
            
            <p>Your password reset request has been approved by an administrator.</p>
            
            <div class="instructions">
                <strong>📱 Instructions:</strong>
                <ol>
                    <li>Open the <strong>UOP Platform</strong> desktop application</li>
                    <li>Click on <strong>"Reset Password"</strong> on the login screen</li>
                    <li>Enter your email address</li>
                    <li>Enter the reset token below when prompted</li>
                </ol>
            </div>
            
            <div class="token-box">
                <p style="margin: 0 0 10px 0; font-size: 14px; color: #6b7280;">Your Reset Token:</p>
                <p class="token">{}</p>
            </div>
            
            <div class="warning">
                <strong>⚠️ Security Notice:</strong>
                <ul>
                    <li>This token expires in 24 hours</li>
                    <li>Can only be used once</li>
                    <li>All your sessions will be invalidated after reset</li>
                    <li>If you didn't request this, contact your administrator immediately</li>
                    <li>Do not share this token with anyone</li>
                </ul>
            </div>
        </div>
        <div class="footer">
            <p>This is an automated message from UOP Platform.</p>
            <p>Please do not reply to this email.</p>
        </div>
    </div>
</body>
</html>
"#,
            to_name, reset_token
        );

        let text_body = format!(
            "Hello {},\n\nYour password reset request has been approved.\n\nInstructions:\n1. Open the UOP Platform desktop application\n2. Click \"Reset Password\" on the login screen\n3. Enter your email address\n4. Enter this reset token: {}\n\nThis token expires in 24 hours.\n\nUOP Platform",
            to_name, reset_token
        );

        self.send_email(to_email, Some(to_name), subject, &html_body, Some(&text_body))
            .await
    }

    /// Send password reset request notification to admins
    pub async fn send_password_reset_request_to_admin(
        &self,
        admin_email: &str,
        admin_name: &str,
        user_email: &str,
        reason: &str,
    ) -> Result<(), String> {
        let subject = format!("Password Reset Request - {}", user_email);
        
        let html_body = format!(
            r#"
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #dc2626; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .info-box {{ background-color: white; border: 1px solid #e5e7eb; padding: 15px; margin: 15px 0; border-radius: 6px; }}
        .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🔐 Password Reset Request</h1>
        </div>
        <div class="content">
            <p>Hello {},</p>
            
            <p>A user has requested a password reset and requires your approval.</p>
            
            <div class="info-box">
                <p><strong>User Email:</strong> {}</p>
                <p><strong>Reason:</strong> {}</p>
                <p><strong>Time:</strong> {}</p>
            </div>
            
            <p>Please log in to the admin panel to review and approve/reject this request:</p>
            <p><strong>Admin Panel → Password Resets</strong></p>
            
            <p><em>Remember to verify the user's identity before approving.</em></p>
        </div>
        <div class="footer">
            <p>This is an automated message from UOP Platform.</p>
        </div>
    </div>
</body>
</html>
"#,
            admin_name,
            user_email,
            reason,
            chrono::Utc::now().format("%B %d, %Y at %H:%M UTC")
        );

        self.send_email(admin_email, Some(admin_name), &subject, &html_body, None)
            .await
    }

    /// Send account creation notification to admins (from HR)
    pub async fn send_account_creation_request_to_admin(
        &self,
        admin_email: &str,
        admin_name: &str,
        employee_name: &str,
        employee_email: &str,
        department: Option<&str>,
        position: Option<&str>,
        justification: &str,
    ) -> Result<(), String> {
        let subject = format!("New Account Request - {}", employee_name);
        
        let html_body = format!(
            r#"
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #059669; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .info-box {{ background-color: white; border: 1px solid #e5e7eb; padding: 15px; margin: 15px 0; border-radius: 6px; }}
        .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>👤 New Account Request</h1>
        </div>
        <div class="content">
            <p>Hello {},</p>
            
            <p>A new account creation request has been submitted (likely from HR).</p>
            
            <div class="info-box">
                <p><strong>Employee Name:</strong> {}</p>
                <p><strong>Email:</strong> {}</p>
                <p><strong>Department:</strong> {}</p>
                <p><strong>Position:</strong> {}</p>
                <p><strong>Business Justification:</strong></p>
                <p>{}</p>
                <p><strong>Requested:</strong> {}</p>
            </div>
            
            <p>Please review this request in the admin panel:</p>
            <p><strong>Admin Panel → Password Resets → Account Requests</strong></p>
        </div>
        <div class="footer">
            <p>This is an automated message from UOP Platform.</p>
        </div>
    </div>
</body>
</html>
"#,
            admin_name,
            employee_name,
            employee_email,
            department.unwrap_or("Not specified"),
            position.unwrap_or("Not specified"),
            justification,
            chrono::Utc::now().format("%B %d, %Y at %H:%M UTC")
        );

        self.send_email(admin_email, Some(admin_name), &subject, &html_body, None)
            .await
    }

    /// Send new account credentials to HR
    pub async fn send_new_account_to_hr(
        &self,
        hr_email: &str,
        hr_name: &str,
        employee_name: &str,
        employee_email: &str,
        initial_password: &str,
    ) -> Result<(), String> {
        let subject = format!("New Account Created - {}", employee_name);
        
        let html_body = format!(
            r#"
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #4f46e5; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .credentials {{ background-color: #fef3c7; border: 2px solid #f59e0b; padding: 20px; margin: 20px 0; border-radius: 8px; }}
        .warning {{ background-color: #fee2e2; border-left: 4px solid #dc2626; padding: 12px; margin: 20px 0; }}
        .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Account Created Successfully</h1>
        </div>
        <div class="content">
            <p>Hello {},</p>
            
            <p>A new account has been created for <strong>{}</strong>.</p>
            
            <div class="credentials">
                <h3>🔑 Login Credentials</h3>
                <p><strong>Email:</strong> {}</p>
                <p><strong>Initial Password:</strong> <code style="background:#fff; padding:8px; display:inline-block; border-radius:4px;">{}</code></p>
            </div>
            
            <div class="warning">
                <strong>⚠️ Important Security Instructions:</strong>
                <ul>
                    <li>Provide these credentials to the employee during onboarding</li>
                    <li>Employee must change password on first login</li>
                    <li>Do NOT send credentials via unsecured email</li>
                    <li>Provide in person or through secure internal communication</li>
                    <li>Delete this email after credentials are delivered</li>
                </ul>
            </div>
        </div>
        <div class="footer">
            <p>This email contains sensitive information.</p>
            <p>Please handle securely and delete after use.</p>
        </div>
    </div>
</body>
</html>
"#,
            hr_name, employee_name, employee_email, initial_password
        );

        self.send_email(hr_email, Some(hr_name), &subject, &html_body, None)
            .await
    }

    /// Send approval workflow notification
    pub async fn send_approval_notification(
        &self,
        to_email: &str,
        to_name: &str,
        request_type: &str,
        requester_name: &str,
        description: &str,
        amount: Option<f64>,
    ) -> Result<(), String> {
        let subject = format!("Approval Required: {}", request_type);
        
        let amount_html = if let Some(amt) = amount {
            format!("<p><strong>Amount:</strong> ${:.2}</p>", amt)
        } else {
            String::new()
        };
        
        let html_body = format!(
            r#"
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #f59e0b; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .info-box {{ background-color: white; border: 1px solid #e5e7eb; padding: 15px; margin: 15px 0; border-radius: 6px; }}
        .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>⏳ Approval Required</h1>
        </div>
        <div class="content">
            <p>Hello {},</p>
            
            <p>You have a new request requiring your approval.</p>
            
            <div class="info-box">
                <p><strong>Request Type:</strong> {}</p>
                <p><strong>Requested By:</strong> {}</p>
                {}
                <p><strong>Description:</strong></p>
                <p>{}</p>
            </div>
            
            <p>Please log in to review and approve/reject this request:</p>
            <p><strong>UOP Platform → My Tasks</strong></p>
        </div>
        <div class="footer">
            <p>This is an automated message from UOP Platform.</p>
        </div>
    </div>
</body>
</html>
"#,
            to_name, request_type, requester_name, amount_html, description
        );

        self.send_email(to_email, Some(to_name), &subject, &html_body, None)
            .await
    }

    /// Send account locked notification
    pub async fn send_account_locked(
        &self,
        to_email: &str,
        to_name: &str,
        reason: &str,
    ) -> Result<(), String> {
        let subject = "Account Locked - UOP Platform";
        
        let html_body = format!(
            r#"
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #dc2626; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background-color: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }}
        .warning {{ background-color: #fee2e2; border-left: 4px solid #dc2626; padding: 12px; margin: 20px 0; }}
        .footer {{ text-align: center; color: #6b7280; font-size: 12px; margin-top: 30px; }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🔒 Account Locked</h1>
        </div>
        <div class="content">
            <p>Hello {},</p>
            
            <p>Your UOP Platform account has been locked.</p>
            
            <div class="warning">
                <p><strong>Reason:</strong> {}</p>
            </div>
            
            <p>Please contact your IT administrator to unlock your account.</p>
        </div>
        <div class="footer">
            <p>This is an automated message from UOP Platform.</p>
        </div>
    </div>
</body>
</html>
"#,
            to_name, reason
        );

        self.send_email(to_email, Some(to_name), subject, &html_body, None)
            .await
    }
}
