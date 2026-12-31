# PharmaCare

## Project Summary

| Item | Details |
| --- | --- |
| Project type | Django online pharmacy and medical assistant web app |
| Main domain | Medicine catalog, cart, checkout, prescription matching, AI chat |
| Backend | Django + Django REST Framework JSON API under `/api/v1/` |
| Frontend | React 18 single-page app (Vite) in `frontend/`, served by Django |
| Deployment | Gunicorn, WhiteNoise, Docker image on AWS EC2 behind Caddy (see `deploy/`) |

## Tech Stack

| Layer | Technology |
| --- | --- |
| Language | Python |
| Framework | Django 5.2.8 |
| API | Django REST Framework 3.16.1 |
| Database | SQLite by default, PostgreSQL via `DATABASE_URL` |
| Database config | `dj-database-url`, `psycopg2-binary` |
| Cache | Redis via `django-redis`, fallback Django local memory cache |
| AI chat | NVIDIA NIM API, `nvidia/nemotron-3.5-super-vl-120b-a12b`, fallback `nvidia/nemotron-3.5-lightning-30b-a3b` |
| AI vision | NVIDIA Nemotron 3.5 Super VL, fallback Nemotron 3 Nano Omni |
| Speech | Sarvam AI TTS/STT |
| File parsing | PyPDF2, Pillow |
| Email | Django SMTP backend with Brevo SMTP relay |
| Static files | WhiteNoise, Django staticfiles |
| Frontend | React 18, React Router 6, Vite 5 |
| Frontend styling | Hand-built CSS design system (tokens + components), no UI framework |
| Icons | Inline SVG set (`frontend/src/components/Icon.jsx`), no icon font |

## Installed Django Apps

| App | Purpose |
| --- | --- |
| `products` | Catalog, categories, products, product API, prescription upload, cache logic |
| `cart` | Shopping cart, cart item updates, checkout, cart API |
| `accounts` | Registration, email activation, login, logout, profile, order history |
| `Chatbot` | AI assistant, chat API, uploaded file analysis, TTS, STT |
| `api` | JSON API (`/api/v1/`) consumed by the React frontend |
| `app` | Legacy/scaffold app with old product/order models |
| `mr_doctor` | Project settings, root URLs, ASGI/WSGI |

## Main Features

### Product Catalog

| Feature | Implementation |
| --- | --- |
| Home page | Featured products and category list |
| Product listing | Search by query, filter by category, active products only |
| AJAX pagination | Load-more product chunks through partial template |
| Product detail | Product image, price, stock, category, description, prescription badge |
| Product images | Local `ImageField` first, fallback `image_url` |
| Category icons | Slug-based Font Awesome icon mapping |
| Catalog cache | Cached home/list/detail payloads |
| Cache invalidation | Product/category save or delete increments catalog version |
| Seed data | `python manage.py populate_db` creates sample categories and products |

### Prescription Upload

| Feature | Implementation |
| --- | --- |
| Upload page | `/upload-rx/` |
| Input | Prescription image |
| AI extraction | NVIDIA vision model extracts medicine names as JSON |
| Filtering | Removes short and obvious non-medical terms |
| Product matching | Matches detected medicines against active product names |
| Results page | Shows detected medicines and matched products |

### Cart And Checkout

| Feature | Implementation |
| --- | --- |
| Authenticated cart | One cart per logged-in user, duplicate cleanup in cart view |
| Add item | Adds product or increments existing quantity |
| Update item | Updates quantity or deletes when quantity is not positive |
| Remove item | Deletes cart item |
| Cart total | Calculated from cart item subtotals |
| Checkout | Creates `Order` and `OrderItem` records |
| Post-checkout | Clears cart items and redirects home |
| Cart API | Session-key scoped cart viewset |

### Accounts

| Feature | Implementation |
| --- | --- |
| Registration | Creates inactive user with first name, last name, email, password |
| Email activation | Tokenized activation link using Django token generator |
| Login/logout | Custom login/logout views |
| Profile | Editable user details |
| Order history | Shows user orders and order items |
| Password reset | Django auth password reset views and custom templates |
| Profile update email | Sends notification after profile update |

### AI Chatbot

| Feature | Implementation |
| --- | --- |
| Floating assistant | Included on all pages except login/register |
| Languages | English, Hindi, Hinglish |
| Chat API | `/chatbot/api/chat/` |
| Context | User name, cart items, cart total, recent orders |
| Conversation memory | Last 10 saved chat messages |
| File upload | `.txt`, `.pdf`, `.jpg`, `.jpeg`, `.png` |
| PDF parsing | PyPDF2 text extraction |
| Image text extraction | NVIDIA vision model |
| Suggestions | Numbered follow-up questions rendered as clickable chips |
| Text-to-speech | Sarvam AI audio response |
| Speech-to-text | Browser recording sent to Sarvam AI batch transcription |
| Chat storage | `ChatMessage` records for users or anonymous sessions |

### REST API

All frontend data goes through `/api/v1/`. Authentication is Django's session
cookie plus the CSRF token — the SPA is same-origin, so no tokens are stored
in JavaScript.

| Endpoint | Method | Purpose |
| --- | --- | --- |
| `/api/v1/csrf/` | GET | Seed the `csrftoken` cookie before the first write |
| `/api/v1/storefront/` | GET | Home-page payload: featured, deals, newest, categories |
| `/api/v1/categories/` | GET | Categories with active-product counts |
| `/api/v1/products/` | GET | Catalogue: `q`, `category`, `sort`, `rx`, `min_price`, `max_price`, `in_stock`, `page`, `page_size` |
| `/api/v1/products/<slug>/` | GET | Product detail plus related products |
| `/api/v1/auth/me/` | GET | Current user, or `null` when anonymous |
| `/api/v1/auth/me/update/` | PATCH | Update name and email |
| `/api/v1/auth/login/` | POST | Sign in; merges the guest cart into the user cart |
| `/api/v1/auth/register/` | POST | Create an inactive user and email an activation link |
| `/api/v1/auth/logout/` | POST | Sign out |
| `/api/v1/auth/activate/<uid>/<token>/` | POST | Activate an account and sign in |
| `/api/v1/auth/resend-activation/` | POST | Email a new activation link, by `username` or link `uid` |
| `/api/v1/auth/password-reset/` | POST | Email a reset link (same reply whether or not the account exists) |
| `/api/v1/auth/password-reset/<uid>/<token>/` | POST | Set a new password |
| `/api/v1/cart/` | GET | Current cart (user cart when signed in, session cart otherwise) |
| `/api/v1/cart/items/` | POST | Add a product; repeat adds accumulate quantity |
| `/api/v1/cart/items/<id>/` | PATCH, DELETE | Change quantity (0 removes) or delete the line |
| `/api/v1/orders/` | GET | The signed-in user's orders |
| `/api/v1/orders/<id>/` | GET | A single order, scoped to its owner |
| `/api/v1/checkout/` | POST | Place an order from the cart and clear it |
| `/api/v1/prescriptions/analyze/` | POST | Read an Rx image and match products |

The chat widget still calls the pre-existing endpoints at `/chatbot/api/chat/`,
`/chatbot/api/tts/` and `/chatbot/api/transcribe/`.

#### Legacy DRF viewsets

The original scaffold viewsets remain mounted under the legacy prefix:
`/legacy/api/products/` and `/legacy/cart/api/carts/`.

## URL Map

Django owns a small set of prefixes; everything else falls through to the React
shell so client-side routes survive a hard refresh.

| Prefix | Owner |
| --- | --- |
| `/admin/` | Django admin |
| `/api/v1/` | JSON API (`api.urls`) |
| `/chatbot/` | Chat, TTS and transcription endpoints |
| `/static/`, `/media/` | WhiteNoise / media files |
| `/healthz/` | Health check |
| `/legacy/...` | The original server-rendered Django UI, still reachable |
| everything else | `mr_doctor.views.spa` renders the React `index.html` |

### React routes

| Route | Page |
| --- | --- |
| `/` | Home |
| `/medicines` | Catalogue with filters, sort and load-more |
| `/offers` | Catalogue in "offers" mode |
| `/product/:slug` | Product detail with tabs and related products |
| `/cart` | Cart with quantity steppers and bill summary |
| `/checkout` | Address, payment method, order summary (sign-in required) |
| `/order/:id` | Order confirmation (sign-in required) |
| `/account`, `/account/orders`, `/account/prescriptions`, `/account/addresses` | Account dashboard (sign-in required) |
| `/login`, `/register`, `/forgot-password` | Authentication |
| `/reset-password/:uid/:token`, `/activate/:uid/:token` | Email link landings |
| `/upload-prescription` | Rx upload, reading and product matching |
| `/lab-tests` | Diagnostic packages |
| `/about`, `/help`, `/legal/:slug` | Content pages |

### Legacy template URLs

The original Django UI keeps working under `/legacy/`: `/legacy/`,
`/legacy/products/`, `/legacy/product/<slug>/`, `/legacy/upload-rx/`,
`/legacy/cart/`, `/legacy/cart/checkout/`, `/legacy/accounts/login/`,
`/legacy/accounts/register/`, `/legacy/accounts/profile/` and the Django auth
password-reset views under `/legacy/accounts/`.

## Data Models

| Model | App | Main Fields |
| --- | --- | --- |
| `Category` | `products` | `name`, `slug`, `description` |
| `Product` | `products` | `name`, `slug`, `category`, `description`, `price`, `stock`, `image`, `image_url`, `requires_prescription`, `active`, timestamps |
| `Order` | `products` | `user`, `status`, `total_price`, `shipping_address`, timestamps |
| `OrderItem` | `products` | `order`, `product`, `quantity`, `price` |
| `Cart` | `cart` | `user`, `session_key`, timestamps |
| `CartItem` | `cart` | `cart`, `product`, `quantity` |
| `ChatMessage` | `Chatbot` | `user`, `session_id`, `message`, `role`, `created_at` |
| `Productlist` | `app` | `productId`, `productName`, `price`, `image`, `description` |
| `OrderDetail` | `app` | `user` |

## Core Functions And Classes

| File | Functions/Classes |
| --- | --- |
| `products/views.py` | `home`, `product_list`, `product_detail`, `upload_rx`, `ProductsApi` |
| `products/cache.py` | `get_homepage_payload`, `get_product_list_payload`, `get_product_detail_payload`, `invalidate_product_catalog_cache` |
| `products/signals.py` | `clear_product_catalog_cache` |
| `products/serializers.py` | `ProductSerializer` |
| `products/management/commands/populate_db.py` | `Command.handle` |
| `cart/views.py` | `cart_detail`, `add_to_cart`, `remove_from_cart`, `update_cart`, `checkout`, `CartViewSet` |
| `cart/models.py` | `Cart.get_total`, `CartItem.get_subtotal` |
| `cart/serializers.py` | `CartSerializer`, `CartItemSerializer` |
| `accounts/views.py` | `register`, `activate`, `user_login`, `user_logout`, `profile` |
| `accounts/forms.py` | `UserRegisterForm`, `UserLoginForm`, `UserUpdateForm` |
| `Chatbot/views.py` | `home`, `product_list`, `product_detail`, `chat_api`, `text_to_speech_api`, `transcribe_api` |
| `Chatbot/utils.py` | `nvidia_chat`, `get_ai_response`, `extract_text_from_image`, `generate_audio`, `transcribe_audio` |
| `mr_doctor/settings.py` | `env_flag` |

## Frontend

The React app lives in `frontend/` and is built by Vite to `frontend/dist`.
Django picks that directory up in two places: `TEMPLATES['DIRS']` so the
catch-all view can render `index.html`, and `STATICFILES_DIRS` so the bundle is
collected to `/static/spa/`. Vite therefore builds with `base: '/static/spa/'`.

### Layout

| Path | Contents |
| --- | --- |
| `frontend/src/styles/tokens.css` | Every colour, type size, space, radius, shadow and z-index as a CSS custom property |
| `frontend/src/styles/base.css` | Reset, element defaults, layout primitives, small utility set |
| `frontend/src/styles/components.css` | Button, Card, Badge, Field, Alert, Toast, Tabs, Chip, Stepper, Price, ProductCard, Skeleton, EmptyState, Modal, ProgressSteps, TrustStrip |
| `frontend/src/styles/layout.css` | App shell: utility bar, header, search, category nav, mobile bottom nav, footer |
| `frontend/src/styles/pages.css` | Per-screen compositions (hero, catalogue, PDP, cart, checkout, auth, account, Rx) |
| `frontend/src/styles/chat.css` | The assistant launcher and panel |
| `frontend/src/components/ui.jsx` | React wrappers over the component classes |
| `frontend/src/components/Icon.jsx` | Inline SVG icon set |
| `frontend/src/api/client.js` | `fetch` wrapper: CSRF priming, error normalisation, typed endpoints |
| `frontend/src/context/` | `AuthContext`, `CartContext`, `ToastContext` |
| `frontend/src/pages/` | One module per route |

### Design system rules

- Components reference tokens only. Raw hex values and magic pixel numbers do
  not belong in component or page CSS.
- Anything used on more than one screen is a component in `components.css`;
  `pages.css` is for layout composition.
- Scales are deliberately short (four elevation steps, one spacing ramp) so
  screens stay visually consistent.
- Colour has semantic aliases (`--text-muted`, `--surface-card`,
  `--border-subtle`) on top of the raw palette; use the alias.
- `Rx` has its own semantic colour because the prescription badge appears on
  cards, detail pages, the cart and checkout and must read identically.

### Frontend commands

| Command | Purpose |
| --- | --- |
| `npm install` | Install dependencies (run once, inside `frontend/`) |
| `npm run dev` | Vite dev server on `:5173`, proxying `/api`, `/chatbot` and `/media` to Django on `:8000` |
| `npm run build` | Production build to `frontend/dist` |
| `npm run preview` | Serve the production build locally |

### Legacy Django templates

The original server-rendered templates are unchanged and still served under
`/legacy/`: `templates/base.html`, `templates/chatbot.html`, the
`products/`, `cart/` and `accounts/` template directories, and
`templates/registration/`. Transactional emails for the new API live in
`accounts/templates/accounts/emails/`.

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `SECRET_KEY` | Yes | Django secret key |
| `DEBUG` | No | Enables Django debug mode when true |
| `DATABASE_URL` | No | Uses PostgreSQL when set, SQLite when absent |
| `REDIS_URL` | No | Enables Redis-backed cache when set |
| `PRODUCT_CACHE_TTL` | No | Product list/home cache timeout, default `300` |
| `PRODUCT_DETAIL_CACHE_TTL` | No | Product detail cache timeout, default `600` |
| `NVIDIA_API_KEY` | For AI features | Chat, vision, prescription extraction |
| `SARVAM_API_KEY` | For speech features | Text-to-speech and speech-to-text |
| `EMAIL_HOST_USER` | For email | Brevo SMTP username |
| `EMAIL_HOST_PASSWORD` | For email | Brevo SMTP password |

## Local Setup

### Backend

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py createsuperuser
python manage.py populate_db
python manage.py backfill_mrp      # optional: gives demo products a list price
```

### Frontend

```bash
cd frontend
npm install
npm run build        # writes frontend/dist, which Django serves
```

Then `python manage.py runserver` and open `http://127.0.0.1:8000/`.

### Working on the frontend

Run both servers and use the Vite one, which hot-reloads and proxies API calls
to Django:

```bash
python manage.py runserver          # terminal 1 — API on :8000
cd frontend && npm run dev          # terminal 2 — UI on :5173
```

Open `http://127.0.0.1:5173/`. Django does not need a built `dist` for this.

If you open `:8000` without having run `npm run build`, the catch-all view
returns a readable page telling you to build the bundle rather than a 500.

## Useful Commands

| Command | Purpose |
| --- | --- |
| `python manage.py runserver` | Start local server |
| `python manage.py migrate` | Apply database migrations |
| `python manage.py makemigrations` | Create migrations |
| `python manage.py createsuperuser` | Create admin user |
| `python manage.py populate_db` | Add dummy product data |
| `python manage.py backfill_mrp` | Derive a list price (MRP) so cards show a discount; `--dry-run` to preview |
| `python manage.py test` | Run tests |
| `python manage.py collectstatic --noinput` | Collect static files, including the SPA bundle |
| `npm run build` (in `frontend/`) | Rebuild the React bundle |

## Deployment (AWS)

The Docker image builds the React bundle in a `node:22-slim` stage and copies
`frontend/dist` into the Python image before `collectstatic` runs, so CI needs
no extra Node step.

PharmaCare runs on AWS. The original Render deployment stays live during the stabilization period; nothing on Render has been deleted.

### Architecture

| Concern | Service | Notes |
| --- | --- | --- |
| Compute | Single EC2 `t3.micro` instance, Amazon Linux 2023, `i-01b189297307086ee`, `ap-south-1` | AWS App Runner was the original target but is account-gated for new AWS accounts (see "Known issues" below); EC2 was used instead. No ALB/NAT — kept deliberately simple and cheap. |
| App runtime | Docker container (`Dockerfile`) running Gunicorn, managed by Docker Compose (`deploy/docker-compose.yml`) under a systemd unit (`pharmacare.service`) for restart-on-boot | |
| Reverse proxy / TLS | Caddy container, `deploy/Caddyfile`. Issues and auto-renews a real Let's Encrypt certificate | DNS points directly at the EC2 Elastic IP with nothing in front of it (no CDN/proxy), so Caddy's standard ACME HTTP-01 challenge handles public HTTPS end-to-end. |
| Container registry | Amazon ECR, repository `pharmacare` (`564580818691.dkr.ecr.ap-south-1.amazonaws.com/pharmacare`), immutable tags | |
| Database | **Unchanged** — external Supabase Postgres via `DATABASE_URL`. Not migrated; this was already an externally managed database before the AWS move. | |
| Media storage | Amazon S3, bucket `pharmacare-media-564580818691`, only `/media/*` is public-read | Activated via `AWS_STORAGE_BUCKET_NAME` env var; falls back to local disk when unset (local dev unaffected). |
| Secrets | AWS SSM Parameter Store, `SecureString`, under `/pharmacare/*` | `SECRET_KEY`, `DATABASE_URL`, `NVIDIA_API_KEY`, `SARVAM_API_KEY`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD` |
| CI/CD identity | GitHub Actions OIDC, no stored AWS keys. Role `pharmacare-github-actions-deploy`, scoped to `repo:UttamKuma04/Pharmacare:ref:refs/heads/main` | |
| DNS | Hostinger (plain DNS, no proxy/CDN layer), `A` records for apex and `www` pointing directly to the EC2 Elastic IP `15.252.81.199` | |

### Prerequisites

- AWS CLI v2, authenticated via AWS SSO (`aws sso login`, profile used here: `pingbeat-credits`, account `564580818691`, region `ap-south-1`).
- Docker, for building images locally if not relying on CI.

### IAM roles created

| Role | Purpose |
| --- | --- |
| `pharmacare-ec2-instance-role` | Attached to the EC2 instance. Grants `ssm:GetParameter(s)(ByPath)` scoped to `/pharmacare/*`, `kms:Decrypt` scoped to SSM's use of KMS, S3 read/write scoped to `pharmacare-media-564580818691/media/*`, ECR pull scoped to the `pharmacare` repo, plus `AmazonSSMManagedInstanceCore` for Session Manager access (no SSH key/open port 22 exists). |
| `pharmacare-github-actions-deploy` | Assumed by GitHub Actions via OIDC. Grants ECR push to the `pharmacare` repo and `ssm:SendCommand`/`GetCommandInvocation` scoped to the one instance, to trigger deploys. |
| `pharmacare-apprunner-instance-role`, `pharmacare-apprunner-ecr-access-role` | Created for the original App Runner plan; currently unused while App Runner is account-gated (see below). Harmless to leave, or delete if the EC2 path is kept long-term. |

### Environment variables

Non-secret, set directly on the App Runner/EC2 service: `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `AWS_STORAGE_BUCKET_NAME`, `AWS_S3_REGION_NAME`.

Secret, read from SSM Parameter Store at `/pharmacare/<NAME>` (never committed, never in `.env` in git): `SECRET_KEY`, `DATABASE_URL`, `NVIDIA_API_KEY`, `SARVAM_API_KEY`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`. Update a value with:

```bash
aws ssm put-parameter --name "/pharmacare/<NAME>" --value "<new-value>" --type SecureString --overwrite --region ap-south-1
```

Then redeploy (see below). Each deploy runs `deploy/refresh-env.sh` on the instance, which copies every `/pharmacare/*` value into `/opt/pharmacare/app.env`; restarting the container alone does not pick up a new value. To redeploy without a code change: `gh workflow run deploy.yml --ref main`.

### Deploy / redeploy

Automatic: push to `main` triggers `.github/workflows/deploy.yml`, which runs tests, builds the image, pushes to ECR with a unique tag, and uses SSM Run Command (no SSH) to pull the new image on the EC2 instance, restart the `app` container, and run `python manage.py migrate` before confirming `/healthz/` returns 200. The job fails (and does not leave the box on a broken image reference) if the health check doesn't pass.

Manual redeploy to a specific tag:

```bash
aws ssm send-command --instance-ids i-01b189297307086ee --document-name AWS-RunShellScript \
  --parameters 'commands=["sed -i \"s/^IMAGE_TAG=.*/IMAGE_TAG=<tag>/\" /opt/pharmacare/.env","cd /opt/pharmacare && docker compose pull app && docker compose up -d app"]' \
  --region ap-south-1
```

### Rollback

Re-run the manual redeploy command above with the previous known-good image tag (ECR repository is immutable-tagged, so every past tag is still pullable). Database migrations are additive/forward-only as applied; no destructive migration has been run as part of this change.

### Database migrations / backup

The database is Supabase-managed Postgres and was **not migrated** — AWS compute connects to the same instance the Render deployment used. Supabase handles its own automated backups (see the Supabase dashboard, Database → Backups) independent of this AWS migration. `python manage.py migrate` runs automatically on each deploy via the GitHub Actions workflow.

### Monitoring / logs

```bash
# Session Manager shell (no SSH key needed)
aws ssm start-session --target i-01b189297307086ee --region ap-south-1

# App/Caddy container logs
docker compose -f /opt/pharmacare/docker-compose.yml --project-directory /opt/pharmacare logs app --tail 100
docker compose -f /opt/pharmacare/docker-compose.yml --project-directory /opt/pharmacare logs caddy --tail 100
```

### Known issues / manual follow-ups

- **AWS App Runner is blocked for this AWS account** (`564580818691`), which was only added to its AWS Organization on 2026-10-28. `CreateService` fails with `"Account ... can't create new App Runner services"` — a new-account trust restriction, not a quota or permissions issue (confirmed: quota shows 30 services allowed; a dry-run EC2 launch succeeds fine). This commonly clears in 24-48 hours, or can be expedited via a free AWS "Account & Billing" support case. EC2 was used instead for this migration; switching back to App Runner later is optional, not required.
- The EC2 instance is a single point of failure (no auto-scaling/multi-AZ). Acceptable for current traffic; revisit if load grows.
- Render resources (web service, any attached disk) are intentionally still live and untouched. Decommission only after an explicit go-ahead once the AWS deployment has stabilized.

### Estimated monthly cost (ap-south-1, approximate)

| Item | Estimate |
| --- | --- |
| EC2 `t3.micro` | ~$0 if within the account's AWS Free Tier (750 hrs/month for 12 months on a new account), otherwise ~$7-8/mo |
| Elastic IP (attached to a running instance) | $0 |
| ECR storage | Cents/month at this image size/count |
| S3 (media bucket) | Cents/month at current product-image volume |
| SSM Parameter Store (standard params) | $0 |
| Data transfer out | Usage-dependent, typically a few dollars/month at low traffic |
| **Total** | **Roughly $0-15/month**, excluding Supabase (external DB) and NVIDIA/Sarvam API usage (both unchanged by this migration) |

No ALB, NAT Gateway, or RDS instance was provisioned, per the cost-conscious design goal.

## Testing

```bash
python manage.py test
```

| Test area | File |
| --- | --- |
| JSON API: catalogue, auth, cart, checkout, SPA routing (25 tests) | `api/tests.py` |
| Sign-up, activation, sign-in, password reset, profile | `api/test_auth.py` |
| Product cache behaviour | `products/tests.py` |
| Empty scaffold tests | `accounts/tests.py`, `cart/tests.py`, `Chatbot/tests.py`, `app/tests.py` |

`api/tests.py` covers the behaviour the frontend depends on: search and filter
combinations, discount derivation from MRP, session-scoped guest carts, the
guest-cart merge on sign-in, order ownership scoping, checkout validation, and
that unknown paths reach the SPA while `/api/` paths still 404.

CI runs against SQLite (no `DATABASE_URL` set). Locally, point `DATABASE_URL`
at a scratch SQLite file rather than your real Postgres, since the test runner
creates and drops a database:

```bash
DATABASE_URL="sqlite:///test_run.sqlite3" python manage.py test
```
