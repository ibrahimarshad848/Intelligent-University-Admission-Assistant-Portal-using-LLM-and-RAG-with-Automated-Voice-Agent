# Testing

How to re-run every automated check used in the test report.

| Suite | Command | What it covers |
|---|---|---|
| Backend unit + integration | `cd backend && pytest -v` | rules, API, calls, mail, reminders, voice agent, security |
| Security only | `cd backend && pytest tests/test_security.py -v` | login on every private route, admin-only routes, forged tokens, SSRF guard, uploads, injection inputs, headers, CORS, rate limits, passwords |
| Coverage | `cd backend && pytest --cov=app` | statement coverage of `backend/app` |
| Python dependency scan | `pip-audit -r backend/requirements.txt` | known CVEs in backend packages |
| Static security scan | `bandit -r backend/app` | risky Python patterns |
| Frontend dependency scan | `cd frontend && npm audit` | known CVEs in npm packages |
| UI + responsive | `cd frontend && npx vite --port 5173 &` then `node tests/ui-smoke.cjs` | every page on laptop, tablet, phone; role guards; chat; eligibility |

The UI test mocks the API, so it needs no keys. Screenshots and `results.json` go to `frontend/ui-test-results/`.
