# Switch on Google sign-in

This is a one-time setup of about 30 minutes, in three accounts: Supabase (stores the entries), Google Cloud (lets people sign in) and Vercel (runs the site). Until it is done, the site works without accounts and never mentions them.

You will copy five values between the three. Only one is secret, the Google client secret. It goes into Supabase and nowhere else: not into GitHub, Vercel or a chat.

| Value | Comes from | Goes into |
| --- | --- | --- |
| Site address, such as `https://your-site.vercel.app` | Vercel | Supabase |
| Callback address | Supabase | Google |
| Client ID | Google | Supabase |
| **Client secret** | Google | Supabase only |
| Project URL and publishable key | Supabase | Vercel |

## 1. Vercel: settle the site address

1. Open the project, then **Settings** and **Domains**.
2. If the address contains a name that isn't cleared yet, change it to a neutral one.
3. Note the address. The steps below call it the site address.

## 2. Supabase: make the database

1. Sign in at [supabase.com/dashboard](https://supabase.com/dashboard) and choose **New project**.
2. Give it a neutral name. Let it generate the database password, and keep that in a password manager. The app doesn't need it.
3. For the region, choose the specific region **Southeast Asia (Singapore)**. It can't be changed later.
4. When the project is ready, open **SQL Editor**, paste in all of [`supabase/schema.sql`](../supabase/schema.sql) and press **Run**. It should finish without an error.
5. Open **Authentication**, then **URL Configuration**. Set **Site URL** to the site address. Under **Redirect URLs**, add the site address followed by `/`.
6. Open **Authentication**, then the sign-in providers, then **Google**. Copy the callback address shown there. It looks like `https://abcd1234.supabase.co/auth/v1/callback`. Leave this tab open.

## 3. Google Cloud: allow sign-in

1. Go to [console.cloud.google.com](https://console.cloud.google.com/) and create a project with a neutral name.
2. Search for **Google Auth Platform** and press **Get started**.
3. App name: the working title, `What's Cookin`. People see this, so don't use a name that isn't cleared. Support email: yours. Google shows it to people who sign in.
4. Audience: **External**. Contact: your email. Accept the policy and press **Create**.
5. Leave the publishing status on **Testing**, don't upload a logo, and don't add extra scopes.
6. Open **Clients**, then **Create client**. Type: **Web application**. Under **Authorized redirect URIs**, add the callback address from Supabase. Press **Create**.
7. Copy the **Client ID** and **Client secret** straight away. Google shows the full secret only once.
8. Go back to the Supabase tab, switch Google on, paste in both and press **Save**.

## 4. Vercel: connect the site

1. In Supabase, press **Connect** at the top, or open **Settings** and **API Keys**. Copy the **Project URL** and the **publishable key**, which starts with `sb_publishable_`. Never use a key that starts with `sb_secret_`.
2. In Vercel, open **Settings**, then **Environment Variables**. Add these two for **Production**:
   - `VITE_SUPABASE_URL`: the project URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: the publishable key
3. Open **Deployments**, open the menu beside the latest production one and choose **Redeploy**. The values only take effect in a new deployment.

These two values are visible to anyone who opens the site. That is how Supabase is meant to work: the rules in `schema.sql` protect the entries.

## 5. Try it

1. Open the site, add some food and sign in. The food should still be there.
2. Sign in on a second device. It should show the same food, and ask about foods to avoid before it shows meals.
3. Sign in with a second Google account. It should not show the first account's food.
4. Delete the second account in the app. It should disappear from **Authentication**, **Users** in Supabase.

## Good to know

- **Testing mode doesn't keep strangers out.** The app asks Google only for a name, an email and a picture, and Google lets anyone sign in to such an app. To stop new accounts while the site is private, turn off new sign-ups in Supabase's sign-in settings after your own accounts exist.
- Google's screen shows the `supabase.co` address as well as the app name. A custom domain on a paid Supabase plan changes that.
- A free Supabase project pauses after a quiet week and has no backups. Move to a paid plan before the public launch.
- Preview links of pull requests run without accounts, so tests never touch real entries.
