This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Account setup

1. Set `API_BASE_URL` to the Chanvor backend in `.env`. The backend needs JWT and SMTP settings to issue sessions and deliver signup codes.
2. To enable Google sign-in, set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in the storefront and `GOOGLE_CLIENT_ID` in the backend to the same OAuth web client ID. Add the storefront origin to that client's authorized JavaScript origins in Google Cloud.

Signup verifies the six-digit email code before collecting the profile. The storefront uploads profile photos through `POST /product/upload-image` and saves the returned path in `PATCH /auth/profile`. Set `IMAGE_BASE_URL` to the origin that serves the uploaded files. When the backend requires an upload key, set the same `PRODUCT_ADMIN_KEY` in the storefront's server environment. The storefront keeps the backend session token in an HTTP-only cookie and loads account details from `GET /auth/me`.

The account pages play `public/chanvor-smooth.webm` by default. To change it, set `AUTH_HOODIE_VIDEO_URL` in `.env` to a video URL or a root-relative URL for a file in `public`.

Set `CONTACT_EMAIL` in `.env` to display the homepage contact email and email button. Restart the development server or rebuild the production site after changing it.
