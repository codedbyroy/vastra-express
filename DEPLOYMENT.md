# Always-on deployment

## Prepare PostgreSQL

1. Keep `prisma/schema.prisma` set to `sqlite` for local development. In a separate production branch, change its datasource `provider` to `postgresql` and commit it before building the image. Prisma generates a provider-specific client at build time; changing `DATABASE_URL` alone is insufficient.
2. Create a PostgreSQL database and set `DATABASE_URL` to its connection URL. Back up existing data and plan a separate data migration: changing the provider and running `db push` does not copy SQLite data.
3. Set the production variables below. The container runs `prisma db push` at every start; review schema changes and back up the database before deployment. Prisma may refuse destructive changes.

## Production variables

- `DATABASE_URL`: PostgreSQL connection URL.
- `JWT_SECRET`: a long, random secret. `ADMIN_PIN`: a strong, unique admin PIN.
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID`: Twilio Verify SMS credentials. All three are required for real OTP; missing any enables the fixed demo OTP, including in production. Another SMS provider requires code changes.
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`: web-push key pair and contact URI, such as `mailto:admin@example.com`.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: only if a Cloudinary integration is added; this codebase does not currently consume them.
- `CRON_SECRET`: random secret for the order-expiry endpoint. Schedule an authenticated POST to `/api/cron/order-expiry` with `Authorization: Bearer <CRON_SECRET>`.
- Optional shop contact: `SHOP_PHONE` and `NEXT_PUBLIC_SHOP_PHONE`.
- After deployment, configure `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and matching `NEXT_PUBLIC_RAZORPAY_KEY_ID` before accepting online payments. Set the Razorpay webhook URL to `https://your-domain/api/payments/razorpay/webhook`. Without keys, online payments fail.

`NEXT_PUBLIC_*` values are embedded during `npm run build`. Supply them as Docker build arguments and rebuild and redeploy whenever they change; runtime environment variables alone do not update the browser bundle. Never pass secrets as build arguments.

## Railway (Singapore)

1. Create a Railway project and PostgreSQL service. Select the Singapore region for the application and database where available.
2. Connect the production branch and use the root Dockerfile. Set the variables above on the application service, including the PostgreSQL connection URL. Make the `NEXT_PUBLIC_*` values available as Docker build arguments in Railway's build configuration.
3. Deploy, expose port 3000 through Railway's public domain, and verify sign-in and database access over HTTPS. Keep the service running without sleep. Configure the order-expiry scheduler separately.
4. Add the Razorpay values and webhook after deployment, then rebuild and redeploy with the public key as a build argument.

## Mumbai or Bangalore VPS

1. Provision a VPS in the desired region, install Docker, and provision reachable PostgreSQL with backups. Clone the production branch on the VPS.
2. Store runtime variables in a private `production.env` file outside the build context, with restrictive permissions. Build the image with public values, for example:

   ```sh
   docker build --build-arg NEXT_PUBLIC_VAPID_PUBLIC_KEY="your-public-key" --build-arg NEXT_PUBLIC_RAZORPAY_KEY_ID="your-public-key-id" -t vastra-express .
   docker run -d --name vastra-express --restart unless-stopped --env-file /path/to/production.env -p 127.0.0.1:3000:3000 vastra-express
   ```

3. Point a domain at the VPS and configure a reverse proxy with HTTPS to `127.0.0.1:3000`. Schedule the order-expiry POST, then verify sign-in and database access.
4. Add the Razorpay values and webhook after deployment. Rebuild with the public key and recreate the container with the updated environment file.
