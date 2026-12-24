# Login page setup

The login page has: email and password with a show/hide eye, "Forgot Password?", Sign in, and Google, GitHub and Facebook buttons.
Do these steps once, in this order.

## 1. Run migration 0006 (1 minute)

Supabase > SQL Editor > paste the whole of `supabase/migrations/0006_oauth_profile_names.sql` > Run.
It makes people who sign in with Google, GitHub or Facebook get their real name on their profile.
Run it only once. "Success" is what you want to see.

## 2. Add one more redirect link in Supabase (1 minute)

Supabase > Authentication > URL Configuration > Redirect URLs > Add URL:

    https://YOUR-VERCEL-LINK/auth/reset

Keep the `/auth/callback` link you added before. Save.
This is what makes the "Forgot Password?" email link work.

## 3. Check Forgot Password

On the live site click "Forgot Password?", type your email, open the email, click the link, set a new password.
Open the link in the same browser you asked from. Supabase's free email sender is limited to a few emails an hour.

## 4. Google, GitHub and Facebook buttons

The buttons are always visible. A button works only after you switch that provider on in Supabase.
Until then, clicking it shows a message saying it is not set up yet, and email login keeps working.
Nothing needs to be changed in the code or in Vercel when you switch a provider on.

Every provider asks for the same Supabase callback address. Find it in Supabase >
Authentication > Sign In / Providers > (provider) > "Callback URL". It looks like:

    https://YOUR-PROJECT-ID.supabase.co/auth/v1/callback

**GitHub (easiest, about 5 minutes)**
1. github.com > your photo > Settings > Developer settings > OAuth Apps > New OAuth App.
2. Application name: SpendWise. Homepage URL: your Vercel link. Authorization callback URL: the Supabase callback address above.
3. Register application. Copy the Client ID. Click Generate a new client secret and copy it.
4. Supabase > Authentication > Sign In / Providers > GitHub > switch on, paste both, Save.

**Google (about 15 minutes)**
1. console.cloud.google.com > create a project > set up the OAuth consent screen (External, app name SpendWise, your email).
2. Create credentials > OAuth client ID > Web application. Under Authorized redirect URIs add the Supabase callback address.
3. Copy the Client ID and Client secret into Supabase > Sign In / Providers > Google > switch on > Save.
4. Publish the consent screen to production, otherwise only listed test users can log in. Google's menus change often, so follow the names loosely.

**Facebook (hardest)**
Needs a Meta developer app (developers.facebook.com). While the app is in Development mode only you and added testers can log in.
Going live needs a privacy policy page and a review. For a college demo, GitHub and Google are enough.

**Apple** is not on this design. It needs a paid Apple Developer account, so it is left out.
