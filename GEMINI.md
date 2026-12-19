# OrganizationalStructure — Server Deployment Reference

When providing offline update commands for the production server (`rasam@sakhtar`):

- **Compose directory:** `/home/rasam/deploy/sakhtar`
- **Compose file:** `/home/rasam/deploy/sakhtar/docker-compose.yml`
- **Images used directly by compose (no `:latest` retag needed):**
  - `orgstructure-backend:offline` (container: `orgstructure-backend`, internal port `5197`)
  - `orgstructure-frontend:offline` (container: `orgstructure-frontend`, internal port `6300`)
  - `orgstructure-proxy` (`nginx:alpine`, host port `80`)
- Always `cd /home/rasam/deploy/sakhtar` before running `sudo docker compose up -d --force-recreate orgstructure-backend orgstructure-frontend`.
- Always run `sudo docker restart orgstructure-proxy` right after recreating backend/frontend containers so nginx refreshes their Docker internal IPs (otherwise `502 Bad Gateway`).
- Ports `5197` and `6300` are internal only (not published to host); verify health through `orgstructure-proxy` on port `80` (e.g. `curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1/`).
