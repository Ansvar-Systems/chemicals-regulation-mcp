# Security Policy

## Supported Versions

| Version | Supported |
|---------|-----------|
| 1.x     | Yes       |
| 0.x     | Best effort |

## Reporting a Vulnerability

If you discover a security vulnerability, please report it responsibly:

1. **Do not** open a public GitHub issue
2. Email **security@ansvar.eu** with:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
3. We will acknowledge within 48 hours and provide a timeline for a fix

## Security Measures

- All dependencies are monitored via Dependabot
- CodeQL static analysis runs on every PR
- Secret scanning with push protection is enabled
- The database is opened in read-only mode at runtime
- All user input is validated via Zod schemas
- FTS5 queries are escaped to prevent query injection
- LIKE patterns escape wildcards to prevent result set manipulation
- Docker image runs as non-root user with dropped capabilities
