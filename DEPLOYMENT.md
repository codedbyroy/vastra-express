# Deploy on a Mumbai or Bangalore VPS

1. Provision an always-on VPS in Mumbai or Bangalore, point your domain's A/AAAA records at it, and allow ports 80 and 443. Install Docker Engine, the Docker Compose plugin, Caddy, and cron. Clone this repository on the VPS.
2. Copy `.env.example` to `.env.production` and restrict access: `chmod 600 .env.production`. Generate unique `JWT_SECRET`, `ADMIN_PIN`, `CRON_SECRET`, and a URL-safe `POSTGRES_PASSWORD`. Set `DATABASE_URL='postgresql://vastra:YOUR_PASSWORD@db:5432/vastra?schema=public'` using the same password. Keep this file private.
3. Configure `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_VERIFY_SERVICE_SID` for real OTP. Missing any enables the fixed demo OTP, even in production. Configure all three `CLOUDINARY_*` values for image uploads. Set the web-push `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, and `VAPID_SUBJECT` (for example `mailto:admin@example.com`). Set `SHOP_PHONE` and `NEXT_PUBLIC_SHOP_PHONE` to the shop number.
4. Start the services from the repository root:

   ```sh
   docker compose --env-file .env.production up -d --build
   docker compose --env-file .env.production ps
   docker compose --env-file .env.production logs app
   ```

   Compose reads build arguments from `--env-file`; `env_file` also supplies the app's runtime environment. Public `NEXT_PUBLIC_*` values are embedded at build time: rebuild whenever they change. The local Prisma schema remains SQLite; the Docker build generates a PostgreSQL client. Container startup runs `prisma db push --skip-generate`. Back up PostgreSQL and review schema changes before updates; `db push` does not migrate existing SQLite data. Back up the `pgdata` volume regularly and test restores.
5. Configure Caddy on the host. Replace the domain below in `/etc/caddy/Caddyfile`, then reload Caddy (`sudo systemctl reload caddy`):

   ```caddyfile
   shop.example.com {
       reverse_proxy 127.0.0.1:3000
   }
   ```

   Caddy obtains and renews HTTPS certificates automatically when DNS and ports 80/443 are reachable. Verify the site, admin login, database, uploads, OTP, and push over HTTPS.
6. Schedule order expiry. Create a root-owned script outside the repository, for example `/etc/vastra-order-expiry.sh`, with mode `700`. Insert the same `CRON_SECRET` and your domain; keep the script private:

   ```sh
   #!/bin/sh
   curl --fail --silent --show-error -X POST -H 'Authorization: Bearer YOUR_CRON_SECRET' https://shop.example.com/api/cron/order-expiry
   ```

   Add `* * * * * /etc/vastra-order-expiry.sh` with `sudo crontab -e`. Check cron logs and the endpoint response.
7. Before accepting online payments, create Razorpay live keys. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and matching `NEXT_PUBLIC_RAZORPAY_KEY_ID` in `.env.production`. Configure the live webhook URL `https://shop.example.com/api/payments/razorpay/webhook` and matching secret in Razorpay. Rebuild and restart using the Compose command above, then verify a live payment and webhook. Never pass secrets as build arguments.
