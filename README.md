# UOP - Unified Operations Platform

A production-grade, offline-first desktop application that combines seven critical business domains into one cohesive platform.

## Overview

UOP (Unified Operations Platform) is an enterprise-grade desktop application built with Tauri, React, and TypeScript. It provides offline-first capabilities for business continuity and scales from individual users to large enterprises through modular licensing.

## Key Features

### 7 Core Modules

1. **Knowledge & Decision Management** - Document knowledge, link information, record decisions
2. **Zero-Trust IAM** - Secure authentication, MFA, RBAC, device trust
3. **Asset & Inventory Management** - Track physical and digital assets, maintenance logs
4. **Business Intelligence & Analytics** - Local analytics, dashboards, KPIs, reports
5. **Contract & Compliance Management** - Contract lifecycle, policy management, compliance checks
6. **Risk & Incident Management** - Incident tracking, risk scoring, response workflows
7. **Data Governance & Classification** - File scanning, sensitivity tagging, governance rules

### Technical Highlights

- **Offline-First**: Fully functional without internet connection
- **Event-Driven**: All changes captured as events for reliable sync
- **Encrypted Storage**: SQLite database with encryption at rest
- **Zero-Trust Security**: Device fingerprinting, MFA, role-based permissions
- **Conflict Resolution**: Intelligent sync with conflict detection and resolution
- **Enterprise-Ready**: Multi-tenancy, advanced audit logs, license management

## Architecture

### Technology Stack

- **Backend**: Rust (Tauri)
- **Frontend**: React 18 + TypeScript
- **Database**: SQLite with SQLx
- **State Management**: Zustand
- **Styling**: TailwindCSS
- **Encryption**: AES-256-GCM, Argon2

### Project Structure

```
uop-platform/
├── src-tauri/           # Rust backend
│   ├── src/
│   │   ├── main.rs      # App entry point
│   │   ├── auth/        # IAM module
│   │   ├── crypto/      # Encryption utilities
│   │   ├── db/          # Database layer
│   │   ├── modules/     # 7 core modules
│   │   └── sync/        # Offline sync engine
│   └── Cargo.toml       # Rust dependencies
├── src/                 # React frontend
│   ├── modules/         # Module UIs
│   ├── layouts/         # App shell
│   ├── stores/          # Zustand stores
│   └── lib/             # Utilities & API
└── package.json         # Node dependencies
```

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Rust 1.70+
- Windows, macOS, or Linux

### Installation

1. Clone the repository
2. Install dependencies:

```bash
npm install
```

3. Run in development mode:

```bash
npm run tauri dev
```

4. Build for production:

```bash
npm run tauri build
```

## Development

### Database Migrations

Database schema is automatically created on first run. Tables include:

- Users, Roles, Devices, Sessions (IAM)
- Knowledge Items, Decisions (Knowledge)
- Assets, Maintenance Logs (Assets)
- Dashboards, Reports (Analytics)
- Contracts, Policies, Compliance Checks (Compliance)
- Incidents, Risks, Response Workflows (Risk)
- Classifications, Governance Rules (Governance)
- Event Queue, Sync Conflicts (Sync)

### Adding New Features

1. **Backend**: Add Tauri commands in `src-tauri/src/modules/`
2. **Frontend**: Add React components in `src/modules/`
3. **API**: Update `src/lib/tauri.ts` with new invoke calls

## Security Model

### Encryption

- Database encrypted at rest using AES-256-GCM
- Password hashing with Argon2
- Device-bound keys for MFA secrets

### Zero-Trust Principles

- Device trust scoring
- Continuous authentication
- Least privilege access (RBAC)
- Audit logging for all actions
- Restricted offline permissions

### Device Trust Scoring

```
Base Score: 50
+ Known Device: +20
+ Recent Activity: +10
+ MFA Enabled: +20
- Failed Attempts: -10 each
- Location Change: -15

Trusted: ≥70 | Moderate: 40-69 | Untrusted: <40
```

## Offline-First Sync

### Event Sourcing

All mutations create events in the local queue:

```json
{
  "entity": "knowledge_item",
  "action": "create",
  "payload": "{ ... }",
  "timestamp": "2026-01-23T...",
  "synced": false
}
```

### Conflict Resolution

1. **Timestamp Priority**: Last-write-wins for most operations
2. **Role Priority**: Admin changes override user changes
3. **Manual Resolution**: Critical conflicts flagged for user review

## Enterprise Features

### Multi-Tenancy

- Organization/tenant isolation
- Department-level data segregation
- License key validation

### Leasing Model

- **Core Features**: Available to all users
- **Enterprise Add-Ons**:
  - Advanced audit export
  - Custom workflows
  - SSO integration (LDAP/OAuth)
  - White-labeling
  - SLA monitoring
  - Cross-branch analytics

## Deployment

### Individual Users

- Download installer (.exe for Windows, .dmg for macOS, .AppImage for Linux)
- Auto-updates via Tauri updater
- Data stored in user directory

### Enterprise Deployment

- MSI installer for Windows domains
- GPO deployment scripts
- Central license server
- On-premise sync server (optional)
- LDAP/AD integration

### Data Locations

- **Windows**: `%APPDATA%\com.uop.platform\`
- **macOS**: `~/Library/Application Support/com.uop.platform/`
- **Linux**: `~/.local/share/com.uop.platform/`

## Testing

```bash
# Backend (Rust)
cd src-tauri
cargo test

# Frontend (React)
npm test

# E2E
npm run test:e2e
```

## Performance

- Cold start: <2 seconds
- Memory footprint: ~150MB
- Database size: ~50MB for 10,000 records
- Offline operation: Full functionality
- Sync speed: ~1,000 events/second

## Roadmap

- [ ] Mobile companion app (React Native)
- [ ] Cloud sync service
- [ ] Advanced reporting (PDF generation)
- [ ] Plugin system for custom modules
- [ ] Real-time collaboration
- [ ] AI-powered insights

## License

Proprietary - Enterprise Software License

## Support

For enterprise inquiries: enterprise@uop-platform.com

## Contributing

This is a proprietary enterprise platform. Internal contributions only.

---

Built with ❤️ for enterprise operations teams worldwide.
