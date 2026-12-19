# OrganizationalStructure — Server Deployment Reference

When providing offline update commands for the production server (`rasam@sakhtar`):

- **Compose directory:** `/home/rasam/deploy/sakhtar`
- **Compose file:** `/home/rasam/deploy/sakhtar/docker-compose.yml`
- **Images used directly by compose (no `:latest` retag needed):**
  - `orgstructure-backend:offline` (container: `orgstructure-backend`, port `5197`)
  - `orgstructure-frontend:offline` (container: `orgstructure-frontend`, port `6300`)
- Always `cd /home/rasam/deploy/sakhtar` before running `sudo docker compose up -d --force-recreate orgstructure-backend orgstructure-frontend`.
- After recreating containers, remind/check nginx reload in case of `502 Bad Gateway` due to cached container IPs.
